(() => {
  const DEFAULT_CLOUD_URL = 'https://vovinam-huyet-chien-gia-toc.onrender.com';
  const get = id => document.getElementById('admin-' + id);
  const serverInput = get('server');
  const keyInput = get('key');
  const workspace = get('workspace');
  const form = get('gift');
  const status = get('status');
  const codeInput = get('code');
  const categories = ['characters', 'skins'];
  let key = '';
  let editing = false;
  let busy = false;
  let lastCatalog = null;

  function resolveInitialServer() {
    try {
      const qs = new URLSearchParams(location.search).get('server');
      if (qs && qs.trim()) return qs.trim().replace(/\/+$/, '');
    } catch (_) {}
    const host = (location && location.hostname) || '';
    if (/^(localhost|127\.0\.0\.1)$/i.test(host) && location.origin) {
      return location.origin.replace(/\/+$/, '');
    }
    return DEFAULT_CLOUD_URL;
  }

  function getApiBase() {
    const raw = (serverInput && serverInput.value ? serverInput.value.trim() : '') || resolveInitialServer();
    return raw.replace(/\/+$/, '');
  }

  if (serverInput) {
    serverInput.value = resolveInitialServer();
  }

  async function request(payload) {
    const response = await fetch(`${getApiBase()}/api/admin/gift-codes`, {
      method: payload ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: payload ? JSON.stringify(payload) : undefined
    });
    const text = await response.text().catch(() => '');
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) {}
    if (!response.ok || !data?.ok) {
      throw new Error(data?.error || `Máy chủ phản hồi lỗi HTTP ${response.status}.`);
    }
    return data;
  }

  function edit(record = null) {
    editing = !!record;
    get('form-title').textContent = editing ? 'Sửa mã' : 'Tạo mã';
    codeInput.value = record?.code || '';
    codeInput.readOnly = editing;
    get('limit').value = record?.limit === null ? 'unlimited' : 'once';
    for (const currency of ['gold', 'diamonds']) get(currency).value = record?.rewards[currency] ?? 0;
    get('enabled').checked = record?.enabled ?? true;
    for (const category of categories) {
      for (const input of get(category).querySelectorAll('input')) {
        input.checked = record?.rewards[category]?.includes(input.value) || false;
      }
    }
    const matsBox = get('raid-materials');
    if (matsBox) {
      for (const input of matsBox.querySelectorAll('input[data-mat]')) {
        const matId = input.getAttribute('data-mat');
        input.value = record?.rewards?.raidMaterials?.[matId] ?? 0;
      }
    }
  }

  function showCatalog(catalog) {
    lastCatalog = catalog;
    for (const category of categories) {
      const fieldset = get(category);
      for (const old of fieldset.querySelectorAll('label')) old.remove();
      for (const [id, name] of catalog[category] || []) {
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = id;
        label.append(box, name);
        fieldset.append(label);
      }
    }
    const matsBox = get('raid-materials');
    if (matsBox) {
      for (const old of matsBox.querySelectorAll('div.mats-grid')) old.remove();
      const grid = document.createElement('div');
      grid.className = 'mats-grid';
      for (const [id, name] of catalog.raidMaterials || []) {
        const label = document.createElement('label');
        const num = document.createElement('input');
        num.type = 'number';
        num.min = '0';
        num.max = '999999';
        num.step = '1';
        num.value = '0';
        num.setAttribute('data-mat', id);
        label.append(name, num);
        grid.append(label);
      }
      matsBox.append(grid);
    }
  }

  function formatRewardSummary(rewards) {
    if (!rewards) return '—';
    const parts = [];
    if (rewards.gold) parts.push(`${Number(rewards.gold).toLocaleString('vi-VN')} Vàng`);
    if (rewards.diamonds) parts.push(`${Number(rewards.diamonds).toLocaleString('vi-VN')} KC`);
    if (rewards.characters?.length) parts.push(`${rewards.characters.length} Tướng`);
    if (rewards.skins?.length) parts.push(`${rewards.skins.length} Skin`);
    const matCount = Object.values(rewards.raidMaterials || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
    if (matCount > 0) parts.push(`+${matCount} NL Raid`);
    return parts.join(' · ') || '—';
  }

  function showCodes(codes) {
    get('empty').hidden = codes.length > 0;
    get('rows').replaceChildren(...codes.map(record => {
      const row = document.createElement('tr');
      row.insertCell().textContent = record.code;
      const rewCell = row.insertCell();
      rewCell.className = 'reward-summary';
      rewCell.textContent = formatRewardSummary(record.rewards);
      row.insertCell().textContent = `${record.used} / ${record.limit ?? '∞'}`;
      row.insertCell().textContent = !record.enabled ? 'Đã tắt' : (record.limit !== null && record.used >= record.limit ? 'Hết lượt' : 'Đang mở');

      const actionsCell = row.insertCell();
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'secondary';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard?.writeText(record.code);
          status.textContent = `Đã sao chép mã ${record.code}.`;
        } catch (_) {
          status.textContent = `Mã: ${record.code}`;
        }
      });
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = 'Sửa';
      button.setAttribute('aria-label', `Sửa ${record.code}`);
      button.addEventListener('click', () => {
        if (busy) return;
        edit(record);
        codeInput.focus();
      });
      wrap.append(copyBtn, button);
      actionsCell.append(wrap);
      return row;
    }));
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    get('save').disabled = get('reload').disabled = get('new').disabled = true;
    status.textContent = 'Đang gửi yêu cầu…';
    try { await action(); }
    catch (error) { status.textContent = error.message; }
    finally {
      get('save').disabled = get('reload').disabled = get('new').disabled = false;
      busy = false;
    }
  }

  get('auth').addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      key = keyInput.value;
      keyInput.value = '';
      const data = await request();
      get('auth').hidden = true;
      workspace.hidden = false;
      showCatalog(data.catalog);
      showCodes(data.codes);
      edit();
      status.textContent = '';
      codeInput.focus();
    });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const code = codeInput.value.trim().toUpperCase();
      const rewards = { gold: Number(get('gold').value), diamonds: Number(get('diamonds').value) };
      for (const category of categories) {
        rewards[category] = [...get(category).querySelectorAll('input:checked')].map(input => input.value);
      }
      const matsBox = get('raid-materials');
      if (matsBox) {
        const mats = {};
        for (const input of matsBox.querySelectorAll('input[data-mat]')) {
          const val = Math.max(0, Math.floor(Number(input.value) || 0));
          if (val > 0) mats[input.getAttribute('data-mat')] = val;
        }
        if (Object.keys(mats).length) rewards.raidMaterials = mats;
      }
      const data = await request({ code, create: !editing, rewards,
        limit: get('limit').value === 'once' ? 1 : null, enabled: get('enabled').checked });
      if (!lastCatalog && data.catalog) showCatalog(data.catalog);
      showCodes(data.codes);
      edit(data.codes.find(record => record.code === code));
      status.textContent = `Đã lưu mã ${code}.`;
    });
  });
  get('new').addEventListener('click', () => { edit(); status.textContent = ''; codeInput.focus(); });
  get('reload').addEventListener('click', () => run(async () => {
    const data = await request();
    showCatalog(data.catalog);
    showCodes(data.codes);
    status.textContent = '';
  }));
})();
