(() => {
  const entry = document.getElementById('btn-top-gift-code');
  const dialog = document.getElementById('gift-code-dialog');
  const form = document.getElementById('gift-code-form');
  const input = document.getElementById('gift-code-input');
  const status = document.getElementById('gift-code-status');
  const redeem = document.getElementById('gift-code-redeem');
  const close = document.getElementById('gift-code-close');
  if (!entry || !dialog || !form || !input || !status || !redeem || !close) return;

  entry.addEventListener('click', () => {
    if (dialog.open) return;
    const account = window.accountManager;
    const isServerAccount = !!(account && account.isLoggedIn() && !String(account.token || '').startsWith('local_'));
    redeem.disabled = !isServerAccount;
    input.disabled = redeem.disabled;
    status.textContent = redeem.disabled ? 'Đăng nhập tài khoản máy chủ (S1 Online) để nhận quà.' : '';
    dialog.showModal();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('cancel', event => { if (close.disabled) event.preventDefault(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (redeem.disabled) return;
    const code = input.value.trim();
    close.disabled = redeem.disabled = input.disabled = true;
    status.textContent = 'Đang xử lý…';
    try {
      const result = await window.accountManager.redeemGiftCode(code);
      if (result.ok) {
        input.value = '';
        const summary = `Đã nhận ${result.rewards.join(' · ')}.`;
        status.textContent = summary;
        if (window.uiManager && typeof window.uiManager.showToast === 'function') {
          window.uiManager.showToast(`🎁 ${summary}`);
        }
        if (window.menuManager) {
          if (typeof window.menuManager.updateCurrencyUI === 'function') window.menuManager.updateCurrencyUI();
          if (typeof window.menuManager.updateMenuPlayerBar === 'function') window.menuManager.updateMenuPlayerBar();
          if (typeof window.menuManager.refreshCharSelect === 'function') window.menuManager.refreshCharSelect();
        }
        if (window.raidManager && typeof window.raidManager.render === 'function') {
          window.raidManager.render();
        }
      } else {
        status.textContent = result.error || 'Không nhận được quà. Hãy thử lại.';
      }
    } catch (_) {
      status.textContent = 'Chưa kết nối được máy chủ. Hãy thử lại.';
    } finally {
      close.disabled = redeem.disabled = input.disabled = false;
      input.focus();
    }
  });
})();
