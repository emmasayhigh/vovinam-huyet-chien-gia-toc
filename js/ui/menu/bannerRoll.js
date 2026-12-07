/** Khoảnh khắc triệu hồi của Ma Quỷ Dân Gian Ký. Kết quả do SaveManager cung cấp. */
(() => {
  'use strict';

  const outcomes = {
    'Trượt lượt này': { rarity: 'COMMON', icon: '◇', label: 'TRƯỢT LƯỢT NÀY', seconds: 1.25 },
    '+50 Vàng': { rarity: 'RARE', icon: '🪙', label: 'PHẦN THƯỞNG', seconds: 1.8 },
    '+100 Vàng': { rarity: 'EPIC', icon: '🪙', label: 'PHẦN THƯỞNG', seconds: 2.3 },
    '+3 Kim Cương': { rarity: 'EPIC', icon: '💎', label: 'PHẦN THƯỞNG', seconds: 2.3 },
    '+300 Vàng': { rarity: 'COMMON', icon: '🪙', label: 'CHIẾN LỢI PHẨM', seconds: 1.35 },
    '+500 Vàng': { rarity: 'RARE', icon: '🪙', label: 'PHẦN THƯỞNG', seconds: 1.75 },
    '+1,000 Vàng': { rarity: 'EPIC', icon: '🪙', label: 'KHO BÁU VÀNG', seconds: 2.2 },
    '+20 Kim Cương': { rarity: 'RARE', icon: '💎', label: 'PHẦN THƯỞNG', seconds: 1.75 },
    '+45 Kim Cương': { rarity: 'EPIC', icon: '💎', label: 'KHO BÁU KIM CƯƠNG', seconds: 2.3 },
    '+100 Kim Cương': { rarity: 'MYTHIC', icon: '💎', label: 'ĐẠI NỔ HŨ KIM CƯƠNG!', seconds: 3.1 }
  };
  const costume = { rarity: 'MYTHIC', icon: '✦', label: 'TRANG PHỤC SỰ KIỆN', seconds: 5 };
  const cueSounds = { circle: 'playChime', implode: 'playClick', climax: 'playHeavyHit' };

  function play(result) {
    const host = document.getElementById('game-wrapper');
    const scenes = window.BannerRollScenes;
    const dialog = document.createElement('dialog');
    if (!host || !scenes || typeof dialog.showModal !== 'function') return Promise.resolve();

    const outcome = result.skin ? costume : (outcomes[result.reward] || outcomes['Trượt lượt này']);
    const theme = scenes.theme(outcome.rarity);
    dialog.className = 'banner-roll-dialog';
    dialog.dataset.rarity = outcome.rarity.toLowerCase();
    dialog.dataset.phase = 'summon';
    dialog.style.setProperty('--roll-color', theme.css.main);
    dialog.style.setProperty('--roll-light', theme.css.light);
    dialog.setAttribute('aria-labelledby', 'banner-roll-title');
    dialog.innerHTML = `
      <div class="banner-roll-camera" aria-hidden="true">
        <canvas class="banner-roll-canvas"></canvas>
      </div>
      <h2 id="banner-roll-title" class="banner-roll-title">Ma Quỷ Dân Gian Ký</h2>
      <div class="banner-roll-reveal" hidden>
        <span class="banner-roll-gate" aria-hidden="true"></span>
        <div class="banner-roll-prize">
          <span class="banner-roll-icon" aria-hidden="true"></span>
          <div class="banner-roll-label"></div>
          <strong class="banner-roll-name" role="status"></strong>
        </div>
      </div>
      <button type="button" class="btn banner-roll-action" autofocus>Bỏ qua</button>`;
    host.append(dialog);
    try {
      dialog.showModal();
    } catch (_) {
      dialog.remove();
      return Promise.resolve();
    }

    return new Promise(resolve => {
      const camera = dialog.querySelector('.banner-roll-camera');
      const canvas = dialog.querySelector('canvas');
      const action = dialog.querySelector('.banner-roll-action');
      const quality = scenes.getQuality();
      let frame = 0;
      let watchdog = 0;
      let revealed = false;

      const stopAnimation = () => {
        cancelAnimationFrame(frame);
        clearTimeout(watchdog);
        camera.style.transform = '';
      };

      const reveal = () => {
        if (revealed || !dialog.open) return;
        stopAnimation();
        revealed = true;
        const icon = dialog.querySelector('.banner-roll-icon');
        icon.textContent = outcome.icon;
        if (result.skin?.image) {
          const image = document.createElement('img');
          image.className = 'banner-roll-image';
          image.alt = '';
          image.addEventListener('error', () => { image.remove(); icon.hidden = false; }, { once: true });
          icon.after(image);
          image.src = result.skin.image;
          icon.hidden = true;
        }
        dialog.querySelector('.banner-roll-label').textContent = outcome.label;
        dialog.querySelector('.banner-roll-reveal').hidden = false;
        dialog.querySelector('.banner-roll-name').textContent = result.skin?.bannerName || result.reward;
        dialog.dataset.phase = 'reveal';
        action.textContent = 'Xác nhận';
        action.focus();
        const audio = window.audioManager;
        if (result.skin) audio?.playAchievementFanfare?.();
        else if (outcome.rarity !== 'COMMON') audio?.playChime?.();
      };

      const advance = () => {
        if (revealed) dialog.close();
        else reveal();
      };
      action.addEventListener('click', advance);
      dialog.addEventListener('keydown', event => event.stopPropagation());
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        advance();
      });
      dialog.addEventListener('close', () => {
        stopAnimation();
        dialog.remove();
        resolve();
      }, { once: true });

      const ctx = quality.reduced ? null : canvas.getContext('2d');
      if (!ctx) {
        reveal();
        return;
      }

      try {
        const scene = scenes.create(outcome.rarity, quality);
        const length = outcome.seconds * 1000;
        const rate = scene.totalMs / length;
        const start = performance.now();
        let last = start;
        let lastWidth = 0;
        let lastHeight = 0;
        let cue = 0;
        const render = (now) => {
          if (!dialog.open) return;
          const t = Math.min(scene.totalMs, (now - start) * rate);
          if (t >= scene.totalMs) { reveal(); return; }
          try {
            const w = Math.max(1, canvas.clientWidth);
            const h = Math.max(1, canvas.clientHeight);
            const dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr) || w !== lastWidth || h !== lastHeight) {
              lastWidth = w;
              lastHeight = h;
              canvas.width = Math.round(w * dpr);
              canvas.height = Math.round(h * dpr);
              scene.resize(w, h, dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            scene.render({ ctx, w, h, t, dt: Math.min(70, (now - last) * rate) });
            last = now;
            while (cue < scene.cues.length && scene.cues[cue].at <= t) {
              const sound = cueSounds[scene.cues[cue++].cue];
              if (sound) window.audioManager?.[sound]?.();
            }
            const shake = Math.min(8, scene.shake(t));
            const offset = scenes.shakeOffset(t, shake);
            camera.style.transform = shake > 0.05 ? `translate(${offset.x}px, ${offset.y}px) scale(1.025)` : '';
            frame = requestAnimationFrame(render);
          } catch (_) {
            reveal();
          }
        };
        watchdog = setTimeout(reveal, length + 400);
        frame = requestAnimationFrame(render);
      } catch (_) {
        reveal();
      }
    });
  }

  function playMulti(batch) {
    if (!batch || !Array.isArray(batch.results) || !batch.results.length) return Promise.resolve();
    const host = document.getElementById('game-wrapper');
    const scenes = window.BannerRollScenes;
    const dialog = document.createElement('dialog');
    if (!host || !scenes || typeof dialog.showModal !== 'function') return Promise.resolve();

    const hasMythic = batch.results.some(r => r.skin || r.rarity === 'MYTHIC');
    const topRarity = hasMythic ? 'MYTHIC' : 'EPIC';
    const theme = scenes.theme(topRarity);
    dialog.className = 'banner-roll-dialog banner-roll-dialog-multi';
    dialog.dataset.rarity = topRarity.toLowerCase();
    dialog.dataset.phase = 'summon';
    dialog.style.setProperty('--roll-color', theme.css.main);
    dialog.style.setProperty('--roll-light', theme.css.light);
    dialog.setAttribute('aria-labelledby', 'banner-roll-multi-title');

    const cardsHtml = batch.results.map((item, idx) => {
      const meta = item.skin ? costume : (outcomes[item.reward] || outcomes['+300 Vàng']);
      const rarityCls = (item.rarity || meta.rarity || 'COMMON').toLowerCase();
      const titleText = item.skin ? (item.skin.bannerName || item.skin.name) : item.reward;
      return `
        <div class="brm-slot rarity-${rarityCls}" style="--slot-idx:${idx}">
          ${item.skin?.image
            ? `<img class="brm-slot-img" src="${item.skin.image}" alt="">`
            : `<span class="brm-slot-ico">${meta.icon}</span>`}
          <span class="brm-slot-name">${titleText}</span>
          <span class="brm-slot-tag">${item.skin ? (item.earlyDrop ? 'NỔ HŨ 1%!' : 'BẢO HIỂM') : rarityCls.toUpperCase()}</span>
        </div>`;
    }).join('');

    const sumParts = [];
    if (batch.skinsWon && batch.skinsWon.length) sumParts.push(`✦ ${batch.skinsWon.map(s => s.bannerName || s.name).join(', ')}`);
    if (batch.totalGold > 0) sumParts.push(`🪙 +${batch.totalGold.toLocaleString()} Vàng`);
    if (batch.totalDiamonds > 0) sumParts.push(`💎 +${batch.totalDiamonds.toLocaleString()} Kim Cương`);
    if (batch.refundedDiamonds > 0) sumParts.push(`↩️ Hoàn ${batch.refundedDiamonds} 💎 (đã đủ 4 skin)`);

    dialog.innerHTML = `
      <div class="banner-roll-camera" aria-hidden="true">
        <canvas class="banner-roll-canvas"></canvas>
      </div>
      <h2 id="banner-roll-multi-title" class="banner-roll-title">Ma Quỷ Dân Gian Ký · Quay x${batch.results.length}</h2>
      <div class="banner-roll-reveal brm-reveal-wrap" hidden>
        <span class="banner-roll-gate" aria-hidden="true"></span>
        <div class="brm-grid">${cardsHtml}</div>
        <div class="brm-summary-pill">${sumParts.join(' &nbsp;•&nbsp; ')}</div>
      </div>
      <button type="button" class="btn banner-roll-action" autofocus>Bỏ qua</button>`;
    host.append(dialog);
    try { dialog.showModal(); } catch (_) { dialog.remove(); return Promise.resolve(); }

    return new Promise(resolve => {
      const camera = dialog.querySelector('.banner-roll-camera');
      const canvas = dialog.querySelector('canvas');
      const action = dialog.querySelector('.banner-roll-action');
      const quality = scenes.getQuality();
      let frame = 0, watchdog = 0, revealed = false;

      const stopAnimation = () => { cancelAnimationFrame(frame); clearTimeout(watchdog); camera.style.transform = ''; };
      const reveal = () => {
        if (revealed || !dialog.open) return;
        stopAnimation();
        revealed = true;
        dialog.querySelector('.brm-reveal-wrap').hidden = false;
        dialog.dataset.phase = 'reveal';
        action.textContent = 'Xác nhận';
        action.focus();
        const audio = window.audioManager;
        if (hasMythic) audio?.playAchievementFanfare?.();
        else audio?.playChime?.();
      };
      const advance = () => { if (revealed) dialog.close(); else reveal(); };
      action.addEventListener('click', advance);
      dialog.addEventListener('keydown', event => event.stopPropagation());
      dialog.addEventListener('cancel', event => { event.preventDefault(); advance(); });
      dialog.addEventListener('close', () => { stopAnimation(); dialog.remove(); resolve(); }, { once: true });

      const ctx = quality.reduced ? null : canvas.getContext('2d');
      if (!ctx) { reveal(); return; }
      try {
        const scene = scenes.create(topRarity, quality);
        const length = hasMythic ? 2400 : 1400;
        const rate = scene.totalMs / length;
        const start = performance.now();
        let last = start, lw = 0, lh = 0;
        const render = (now) => {
          if (!dialog.open) return;
          const t = Math.min(scene.totalMs, (now - start) * rate);
          if (t >= scene.totalMs) { reveal(); return; }
          try {
            const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
            const dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr) || w !== lw || h !== lh) {
              lw = w; lh = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); scene.resize(w, h, dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            scene.render({ ctx, w, h, t, dt: Math.min(70, (now - last) * rate) });
            last = now;
            frame = requestAnimationFrame(render);
          } catch (_) { reveal(); }
        };
        watchdog = setTimeout(reveal, length + 350);
        frame = requestAnimationFrame(render);
      } catch (_) { reveal(); }
    });
  }

  window.BannerRoll = { play, playMulti };
})();
