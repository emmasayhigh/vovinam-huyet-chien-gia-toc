(() => {
  if (typeof MutationObserver !== 'function') return;
  const getTabs = list => [...list.querySelectorAll('button[role="tab"]')].filter(tab => !tab.hidden && !tab.disabled);
  const updateTabStops = (tabs, current) => tabs.forEach(tab => { tab.tabIndex = tab === current ? 0 : -1; });

  document.addEventListener('keydown', event => {
    const tab = event.target.closest?.('button[role="tab"]');
    const list = tab?.closest('[role="tablist"]');
    if (list && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      const tabs = getTabs(list);
      const index = tabs.indexOf(tab);
      if (index < 0) return;
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) :
        tabs[(index + (event.key === 'ArrowLeft' ? tabs.length - 1 : 1)) % tabs.length];
      event.preventDefault();
      event.stopPropagation();
      next.click();
      updateTabStops(tabs, next);
      next.focus();
    }
  });

  const closeDetails = (panel, restoreFocus = true) => {
    panel.classList.remove('roster-details-open');
    const trigger = panel.querySelector('[data-roster-details]');
    trigger?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger?.focus();
  };

  document.addEventListener('click', event => {
    const tab = event.target.closest?.('button[role="tab"]');
    const list = tab?.closest('[role="tablist"]');
    if (list) updateTabStops(getTabs(list), tab);
    const trigger = event.target.closest?.('[data-roster-details], [data-roster-details-close]');
    const panel = trigger?.closest('.cs-main-body');
    if (!panel) return;
    if (trigger.hasAttribute('data-roster-details-close') || panel.classList.contains('roster-details-open')) {
      closeDetails(panel);
    } else {
      panel.classList.add('roster-details-open');
      trigger.setAttribute('aria-expanded', 'true');
      panel.querySelector('[data-roster-details-close]')?.focus();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const sheet = document.querySelector('.modal-overlay:not(.hidden) .roster-details-open');
    if (sheet && getComputedStyle(sheet.querySelector('[data-roster-details-close]')).display !== 'none') {
      event.preventDefault();
      event.stopPropagation();
      closeDetails(sheet);
    }
  }, true);

  for (const list of document.querySelectorAll('[role="tablist"]')) {
    const tabs = getTabs(list);
    updateTabStops(tabs, tabs.find(tab => tab.getAttribute('aria-selected') === 'true' || tab.classList.contains('active')) || tabs[0]);
  }

  for (const id of ['char-select-modal', 'training-mode-modal']) {
    const modal = document.getElementById(id);
    if (!modal) continue;
    new MutationObserver(() => {
      const sheet = modal.querySelector('.roster-details-open');
      if (sheet && modal.classList.contains('hidden')) closeDetails(sheet, false);
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  const version = document.getElementById('game-build-version');
  if (version && /^https?:$/.test(location.protocol)) {
    fetch('./package.json', { cache: 'no-cache' }).then(response => response.ok ? response.json() : null).then(build => {
      if (/^\d+\.\d+\.\d+$/.test(build?.version)) version.textContent = ` • v${build.version}`;
    }).catch(() => {});
  }

  const loginGate = document.getElementById('login-gate-overlay');
  const onlineSubtitle = document.getElementById('online-title-subtitle');
  if (loginGate && onlineSubtitle) {
    const updateSubtitle = () => { onlineSubtitle.textContent = loginGate.classList.contains('hidden') ?
      'Võ Đài 1v1 · Vượt ải 2P' : 'Cần đăng nhập để đấu Online'; };
    new MutationObserver(updateSubtitle).observe(loginGate, { attributes: true, attributeFilter: ['class'] });
    updateSubtitle();
  }

  const touch = document.getElementById('touch-controls');
  const hint = document.getElementById('touch-first-hint');
  if (touch && hint) {
    const key = 'vovinam_touch_intro_seen';
    const showHint = () => {
      if (touch.classList.contains('hidden')) return;
      sceneObserver.disconnect();
      try {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
      } catch (_) {}
      hint.hidden = false;
      setTimeout(() => { hint.hidden = true; }, 5500);
    };
    const sceneObserver = new MutationObserver(showHint);
    sceneObserver.observe(touch, { attributes: true, attributeFilter: ['class'] });
    showHint();
  }
})();
