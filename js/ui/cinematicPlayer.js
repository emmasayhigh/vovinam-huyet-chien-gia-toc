/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/ui/cinematicPlayer.js - Quản lý phát video MP4 Opening Hồi I & Ending Kết Hồi I (mượt trên mọi máy)
 */

class CinematicPlayer {
  constructor() {
    this.SEEN_OPENING_KEY = 'vovinam_seen_opening_act1';
    this.CINEMATICS = {
      opening: {
        url: 'assets/cinematics/opening.mp4',
        title: '🎬 OPENING — HỒI I: HUYẾT CHIẾN GIA TỘC (03:28)'
      },
      opening2: {
        url: 'assets/cinematics/opening_act2.mp4',
        title: '🎬 OPENING — HỒI II: ĐẢO NGƯỢC LỤC GIA CHỦY (01:42)'
      },
      ending: {
        url: 'assets/cinematics/ending.mp4',
        title: '🌙 ENDING — KẾT HỒI I: TRĂNG TÀN TRÊN SÂN VẮNG (04:03)'
      }
    };
    this._activeId = null;
    this._onDone = null;
    this._wasPlaying = false;
    this._bgmWasWanted = false;
    this._seenOpening = false;
    this._boundVideoEnded = null;
    this._boundKeyDown = null;
    this._boundSkipClick = null;
    this._boundUnmuteClick = null;
    this._boundContextMenu = null;
    this._boundOverlayClick = null;
    this._boundVideoPlaying = null;
    this._boundVideoWaiting = null;
    this._boundVideoCanPlay = null;
    this._boundVideoError = null;
    this._hasVideoError = false;
  }

  _setStatus(text) {
    if (typeof document === 'undefined') return;
    const statusEl = document.getElementById('cinematic-status');
    if (!statusEl) return;
    if (text) {
      statusEl.textContent = text;
      statusEl.classList.remove('hidden');
    } else {
      statusEl.classList.add('hidden');
    }
  }

  hasSeenOpening() {
    try {
      return this._seenOpening || (typeof localStorage !== 'undefined' && localStorage.getItem(this.SEEN_OPENING_KEY) === '1');
    } catch (_) {
      return this._seenOpening;
    }
  }

  markOpeningSeen() {
    this._seenOpening = true;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.SEEN_OPENING_KEY, '1');
      }
    } catch (_) {}
  }

  resetOpeningSeen() {
    this._seenOpening = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(this.SEEN_OPENING_KEY);
      }
    } catch (_) {}
  }

  _unbindListeners() {
    if (typeof window !== 'undefined' && this._boundKeyDown) {
      window.removeEventListener('keydown', this._boundKeyDown, true);
      this._boundKeyDown = null;
    }
    if (typeof document !== 'undefined') {
      const overlay = document.getElementById('cinematic-overlay');
      const skipBtn = document.getElementById('btn-cinematic-skip');
      const unmuteBtn = document.getElementById('btn-cinematic-unmute');
      const video = document.getElementById('cinematic-video');
      if (this._boundSkipClick && skipBtn) {
        skipBtn.removeEventListener('click', this._boundSkipClick);
        this._boundSkipClick = null;
      }
      if (this._boundUnmuteClick && unmuteBtn) {
        unmuteBtn.removeEventListener('click', this._boundUnmuteClick);
        this._boundUnmuteClick = null;
      }
      if (this._boundOverlayClick && overlay) {
        overlay.removeEventListener('click', this._boundOverlayClick);
        this._boundOverlayClick = null;
      }
      if (this._boundContextMenu && video) {
        video.removeEventListener('contextmenu', this._boundContextMenu);
        this._boundContextMenu = null;
      }
      if (this._boundVideoEnded && video) {
        video.removeEventListener('ended', this._boundVideoEnded);
        this._boundVideoEnded = null;
      }
      if (this._boundVideoPlaying && video) {
        video.removeEventListener('playing', this._boundVideoPlaying);
        this._boundVideoPlaying = null;
      }
      if (this._boundVideoWaiting && video) {
        video.removeEventListener('waiting', this._boundVideoWaiting);
        this._boundVideoWaiting = null;
      }
      if (this._boundVideoCanPlay && video) {
        video.removeEventListener('canplay', this._boundVideoCanPlay);
        this._boundVideoCanPlay = null;
      }
      if (this._boundVideoError && video) {
        video.removeEventListener('error', this._boundVideoError);
        this._boundVideoError = null;
      }
    }
  }

  play(id, opts = {}) {
    const spec = this.CINEMATICS[id];
    const doneCb = opts && typeof opts.onDone === 'function' ? opts.onDone : null;

    if (!spec || typeof document === 'undefined') {
      if (doneCb) doneCb();
      return false;
    }

    const overlay = document.getElementById('cinematic-overlay');
    const video = document.getElementById('cinematic-video');
    const skipBtn = document.getElementById('btn-cinematic-skip');
    const unmuteBtn = document.getElementById('btn-cinematic-unmute');
    const isRealVideo = !!(video && typeof video.tagName === 'string' && video.tagName.toUpperCase() === 'VIDEO');

    if (!overlay || !video || !isRealVideo) {
      if (doneCb) doneCb();
      return false;
    }

    // Đóng phiên trước một cách sạch sẽ (không gọi callback cũ)
    if (this._activeId) {
      this._onDone = null;
      this.close(true);
    }

    this._activeId = id;
    this._onDone = doneCb;
    this._wasPlaying = false;
    this._hasVideoError = false;

    if (window.audioManager) {
      this._bgmWasWanted = !!window.audioManager.bgmWanted;
      if (typeof window.audioManager.stopBGM === 'function') {
        window.audioManager.stopBGM();
      }
    } else {
      this._bgmWasWanted = false;
    }

    if (window.game && window.game.state === 'PLAYING') {
      this._wasPlaying = true;
      window.game.state = 'PAUSED';
    }

    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }

    const canSkip = (id === 'opening' || id === 'opening2' || id === 'ending');
    overlay.classList.remove('hidden');
    if (skipBtn) {
      skipBtn.classList.toggle('hidden', !canSkip);
    }
    if (unmuteBtn) {
      unmuteBtn.classList.add('hidden');
    }
    this._setStatus('⏳ ĐANG TẢI PHIM...');

    this._unbindListeners();

    const attemptPlay = (allowMuteFallback = true) => {
      if (!this._activeId || this._hasVideoError) return;
      try {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err) => {
            if (!this._activeId || this._hasVideoError) return;
            const errName = err && err.name ? err.name : '';
            if (errName === 'NotAllowedError' && allowMuteFallback) {
              try {
                video.muted = true;
                if (unmuteBtn) unmuteBtn.classList.remove('hidden');
                const retry = video.play();
                if (retry && typeof retry.catch === 'function') retry.catch(() => {});
              } catch (_) {}
            } else if (errName !== 'AbortError' && video.error) {
              this._hasVideoError = true;
              this._setStatus('⚠️ KHÔNG TẢI ĐƯỢC VIDEO — BẤM BỎ QUA [ESC] HOẶC NHẤN ĐỂ THỬ LẠI');
            }
          });
        }
      } catch (_) {}
    };

    this._boundSkipClick = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (this._activeId === 'opening' || this._activeId === 'opening2' || this._activeId === 'ending') this.close();
    };
    if (skipBtn) skipBtn.addEventListener('click', this._boundSkipClick);

    const enableSound = (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (video) {
        video.muted = false;
        video.volume = 1;
      }
      if (unmuteBtn) unmuteBtn.classList.add('hidden');
    };
    this._boundUnmuteClick = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      enableSound(e);
    };
    if (unmuteBtn) unmuteBtn.addEventListener('click', this._boundUnmuteClick);

    this._boundOverlayClick = () => {
      if (this._hasVideoError) {
        this._hasVideoError = false;
        this._setStatus('⏳ ĐANG TẢI PHIM...');
        try {
          video.src = spec.url;
          if (typeof video.load === 'function') video.load();
          attemptPlay();
        } catch (_) {}
        return;
      }
      if (video && video.muted) {
        enableSound();
      }
    };
    overlay.addEventListener('click', this._boundOverlayClick);

    // Toàn màn hình không nút tạm dừng; cho phép ESC skip riêng Opening
    this._boundContextMenu = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
    };
    video.addEventListener('contextmenu', this._boundContextMenu);

    this._boundKeyDown = (e) => {
      if (!this._activeId) return;
      if (e.key === 'Escape' && (this._activeId === 'opening' || this._activeId === 'opening2' || this._activeId === 'ending')) {
        e.preventDefault();
        e.stopPropagation();
        this.close();
        return;
      }
      if (e.key === 'Escape' || e.key === ' ' || e.code === 'Space' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', this._boundKeyDown, true);

    this._boundVideoPlaying = () => {
      if (!this._activeId) return;
      this._hasVideoError = false;
      this._setStatus('');
    };
    video.addEventListener('playing', this._boundVideoPlaying);

    this._boundVideoWaiting = () => {
      if (!this._activeId || this._hasVideoError) return;
      this._setStatus('⏳ ĐANG ĐỆM PHIM...');
    };
    video.addEventListener('waiting', this._boundVideoWaiting);

    this._boundVideoCanPlay = () => {
      if (!this._activeId || this._hasVideoError) return;
      if (video.paused) {
        attemptPlay();
      } else {
        this._setStatus('');
      }
    };
    video.addEventListener('canplay', this._boundVideoCanPlay);

    this._boundVideoError = () => {
      if (!this._activeId) return;
      this._hasVideoError = true;
      this._setStatus('⚠️ KHÔNG TẢI ĐƯỢC VIDEO — BẤM BỎ QUA [ESC] HOẶC NHẤN ĐỂ THỬ LẠI');
    };
    video.addEventListener('error', this._boundVideoError);

    this._boundVideoEnded = () => {
      if (!this._activeId) return;
      this.close();
    };
    video.addEventListener('ended', this._boundVideoEnded);

    try {
      video.controls = false;
      video.preload = 'auto';
      video.muted = false;
      video.volume = 1;
      video.src = spec.url;
      if (typeof video.load === 'function') video.load();
      attemptPlay();
    } catch (_) {}

    return true;
  }

  close(skipCallback = false) {
    if (!this._activeId) return;

    this._unbindListeners();
    this._activeId = null;
    this._hasVideoError = false;
    this._setStatus('');

    const cb = skipCallback ? null : this._onDone;
    this._onDone = null;

    if (typeof document !== 'undefined') {
      const overlay = document.getElementById('cinematic-overlay');
      const video = document.getElementById('cinematic-video');
      const skipBtn = document.getElementById('btn-cinematic-skip');
      const unmuteBtn = document.getElementById('btn-cinematic-unmute');
      if (skipBtn) skipBtn.classList.add('hidden');
      if (unmuteBtn) unmuteBtn.classList.add('hidden');
      if (video) {
        try {
          video.pause();
          video.removeAttribute('src');
          if (typeof video.load === 'function') video.load();
        } catch (_) {}
      }
      if (overlay) overlay.classList.add('hidden');
    }

    if (this._wasPlaying && window.game && window.game.state === 'PAUSED') {
      window.game.state = 'PLAYING';
    }
    this._wasPlaying = false;

    const wasBgmWanted = this._bgmWasWanted;
    this._bgmWasWanted = false;
    if (wasBgmWanted && window.audioManager && !window.audioManager.isMuted) {
      if (typeof window.audioManager.playMainTheme === 'function') {
        window.audioManager.playMainTheme();
      }
    }

    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }

    if (cb) {
      cb();
    }
  }
}

window.cinematicPlayer = new CinematicPlayer();
