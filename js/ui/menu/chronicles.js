/**
 * VOVINAM: HUYET CHIEN GIA TOC
 * js/ui/menu/chronicles.js - Bien nien su, tai lieu dieu tra va quyen nham giu bang chung.
 */

class MenuManagerChronicles extends window.MenuManagerSettings {
  // ==========================================================================
  // BIÊN NIÊN SỬ HỌ PHÓ — HỒ SƠ ĐIỀU TRA ĐA LỚP
  // ==========================================================================
  showChronicles(targetTab = 'docs', opts = {}) {
    if (!this.chroniclesModal) return;
    if (opts && typeof opts.fromCampaignHub === 'boolean') {
      this._chroniclesFromCampaignHub = opts.fromCampaignHub;
    } else {
      this._chroniclesFromCampaignHub = !!this._returnToCampaignHub;
    }
    if (window.game && window.game.state === 'PLAYING') {
      this._chroniclesWasPlaying = true;
      window.game.state = 'PAUSED';
    }
    this.refreshChroniclesStats();
    this.switchChroniclesTab(targetTab);
    this.chroniclesModal.classList.remove('hidden');
    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }
  }

  closeChronicles() {
    if (!this.chroniclesModal) return;
    this.chroniclesModal.classList.add('hidden');
    if (this._chroniclesWasPlaying && window.game && window.game.state === 'PAUSED') {
      window.game.state = 'PLAYING';
      this._chroniclesWasPlaying = false;
    } else if (this._chroniclesFromCampaignHub || this._returnToCampaignHub) {
      this._chroniclesFromCampaignHub = false;
      this._returnToCampaignHub = false;
      if (typeof this.showCampaignHub === 'function') {
        this.showCampaignHub();
      }
    }
    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }
  }

  switchChroniclesTab(tabName) {
    this.activeChronTab = tabName;
    const tabBtns = document.querySelectorAll('.chron-tab-btn');
    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    const panels = document.querySelectorAll('.chron-tab-panel');
    panels.forEach(p => p.classList.add('hidden'));

    const activePanel = document.getElementById('chron-tab-' + tabName);
    if (activePanel) activePanel.classList.remove('hidden');

    if (tabName === 'docs') {
      this.renderChroniclesDocs();
    } else if (tabName === 'graph') {
      this.renderChroniclesGraph();
    } else if (tabName === 'questions') {
      this.renderChroniclesQuestions();
    } else if (tabName === 'flashback') {
      this.renderFlashbackTab();
    } else if (tabName === 'epilogues') {
      this.renderChroniclesEpilogues();
    }
  }

  refreshChroniclesStats() {
    const sm = window.saveManager;
    const inv = window.investigationManager;
    if (!sm || !inv) return;

    inv.ensureState(sm);
    const totalDocs = Object.keys(inv.docs).length;
    const foundCount = sm.data.evidenceFound.length;
    const decodedCount = sm.data.evidenceDecoded.length;
    const trust = sm.data.characterTrust;

    const statsBar = document.getElementById('chronicles-stats-bar');
    if (statsBar) {
      statsBar.innerHTML = `
        <div class="stat-pill">VẬT CHỨNG: <strong>${foundCount}/${totalDocs}</strong></div>
        <div class="stat-pill">GIẢI MÃ: <strong>${decodedCount}/${totalDocs}</strong></div>
        <div class="stat-pill trust-pill">TÍN NHIỆM: 
          <span>Đàn Em Họ Phó ${trust.danempho}%</span> · 
          <span>Dung Hải ${trust.dunghai}%</span> · 
          <span>Hoàng Anh ${trust.hoanganh}%</span>
        </div>
      `;
    }
  }

  renderChroniclesDocs() {
    const listEl = document.getElementById('chronicles-doc-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const inv = window.investigationManager;
    const sm = window.saveManager;
    if (!inv || !sm) return;

    const allDocs = Object.values(inv.docs);
    const filter = this.activeChronFilter;

    const filtered = allDocs.filter(doc => {
      if (filter === 'all') return true;
      return doc.type === filter;
    });

    filtered.forEach(doc => {
      const isFound = inv.isFound(doc.id);
      const isDecoded = inv.isDecoded(doc.id);
      const isDestroyed = inv.isDestroyed(doc.id);
      const custody = inv.getCustody(doc.id);

      const card = document.createElement('div');
      card.className = 'chron-doc-card' +
        (!isFound ? ' locked' : '') +
        (isDecoded ? ' decoded' : '') +
        (isDestroyed ? ' destroyed' : '') +
        (this.selectedDocId === doc.id ? ' active' : '');

      let statusBadge = 'CHƯA TÌM THẤY';
      let statusClass = 'badge-locked';
      if (isDestroyed) {
        statusBadge = 'ĐÃ TIÊU HỦY';
        statusClass = 'badge-destroyed';
      } else if (isDecoded) {
        statusBadge = 'ĐÃ GIẢI MÃ';
        statusClass = 'badge-decoded';
      } else if (isFound) {
        statusBadge = 'ĐÃ THU THẬP';
        statusClass = 'badge-found';
      }

      const custodyNames = {
        nghi: 'Hồ sơ Nghị', danempho: 'Đàn Em Họ Phó giữ', dunghai: 'Dung Hải giữ',
        hoanganh: 'Hoàng Anh giữ', huavudai: 'Hứa Vũ Đại giữ', public: 'Công khai', destroyed: 'Đã hủy'
      };

      card.innerHTML = `
        <div class="doc-card-top">
          <span class="doc-type-tag">${doc.typeName}</span>
          <span class="doc-status-badge ${statusClass}">${statusBadge}</span>
        </div>
        <h4 class="doc-title">${isFound ? doc.title : '??? [TÀI LIỆU CHƯA KHÁM PHÁ]'}</h4>
        <p class="doc-short">${isFound ? doc.shortDesc : `Nằm tại: ${doc.timeFound}`}</p>
        <div class="doc-card-foot">
          <span class="doc-origin">${doc.timeFound.split('—')[0].trim()}</span>
          ${isFound ? `<span class="doc-custody">${custodyNames[custody] || 'Nghị giữ'}</span>` : ''}
        </div>
      `;

      card.addEventListener('click', () => {
        this.click();
        this.selectedDocId = doc.id;
        this.renderChroniclesDocs();
        this.renderChroniclesDetail(doc.id);
      });

      listEl.appendChild(card);
    });

    this.renderChroniclesDetail(this.selectedDocId);
  }

  renderChroniclesDetail(docId) {
    const detailEl = document.getElementById('chronicles-doc-detail');
    if (!detailEl) return;

    const inv = window.investigationManager;
    const sm = window.saveManager;
    const doc = inv ? inv.docs[docId] : null;

    if (!doc) {
      detailEl.innerHTML = '<p class="empty-hint">Chọn một tài liệu để đọc hồ sơ chi tiết.</p>';
      return;
    }

    const isFound = inv.isFound(doc.id);
    const isDecoded = inv.isDecoded(doc.id);
    const isDestroyed = inv.isDestroyed(doc.id);
    const custody = inv.getCustody(doc.id);

    if (!isFound) {
      detailEl.innerHTML = `
        <div class="doc-detail-locked">
          <div class="lock-seal">NIÊM PHONG</div>
          <h3>TÀI LIỆU CHƯA ĐƯỢC TÌM THẤY</h3>
          <p>Hồ sơ hiện thất lạc tại: <strong>${doc.timeFound}</strong>.</p>
          <p>Hãy khảo sát chiến trường và thu thập hòm tài liệu mật trước khi giao chiến với thủ lĩnh khu vực.</p>
        </div>
      `;
      return;
    }

    const custodyLabels = {
      nghi: 'Đang lưu trữ trong Hồ sơ cá nhân của Ngô Nhất Nghị',
      danempho: 'Đã bàn giao cho Đàn Em Họ Phó (Kiểm soát công nghệ)',
      dunghai: 'Đã trao cho Phó Dung Hải (Minh oan kẻ lưu đày)',
      hoanganh: 'Đã gửi cho Phó Đặng Hoàng Anh (Trấn thủ sơn hà)',
      huavudai: 'Đã giao cho Hứa Vũ Đại (Mạng lưới ngầm)',
      public: 'Đã công bố rộng rãi trước truyền thông và gia tộc',
      destroyed: 'Đã bị tiêu hủy vĩnh viễn'
    };

    let connectionsHtml = '';
    if (doc.connections && doc.connections.length) {
      connectionsHtml = `
        <div class="doc-connections-box">
          <h4>MỐI LIÊN KẾT BẰNG CHỨNG:</h4>
          <ul>
            ${doc.connections.map(c => `<li><strong>${c.target.toUpperCase()}:</strong> ${c.relation}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    detailEl.innerHTML = `
      <div class="doc-detail-view ${doc.type}-style">
        <div class="doc-detail-header">
          <div class="doc-header-left">
            <span class="detail-badge">${doc.typeName.toUpperCase()}</span>
            <h3 class="detail-title">${doc.title}</h3>
            <span class="detail-source">Nguồn: ${doc.timeFound}</span>
          </div>
          <div class="doc-header-right">
            <span class="detail-custody-tag">${custodyLabels[custody] || custody}</span>
          </div>
        </div>

        <div class="doc-parchment-content">
          <pre class="doc-text">${doc.content}</pre>
        </div>

        ${isDecoded ? `
        <div class="doc-decoded-box">
          <div class="decoded-badge">KẾT QUẢ PHÂN TÍCH & GIẢI MÃ</div>
          <pre class="decoded-text">${doc.decodedContent}</pre>
        </div>
        ` : `
        <div class="doc-decode-prompt">
          <p>Tài liệu còn nhiều đoạn mã ẩn và dấu tích chưa được đối chiếu.</p>
          <button id="btn-decode-doc" class="btn btn-secondary">GIẢI MÃ HỒ SƠ</button>
        </div>
        `}

        <div class="doc-question-box">
          <span class="q-seal">NGHI VẤN</span>
          <div class="q-content">
            <strong>CÂU HỎI CHƯA CÓ LỜI GIẢI</strong>
            <p>${doc.unresolvedQuestion}</p>
          </div>
        </div>

        ${connectionsHtml}

        <div class="doc-detail-actions">
          <button id="btn-change-custody" class="btn btn-primary">PHÂN ĐỊNH QUYỀN NẮM GIỮ</button>
        </div>
      </div>
    `;

    const btnDecode = document.getElementById('btn-decode-doc');
    if (btnDecode) {
      btnDecode.addEventListener('click', () => {
        this.click();
        inv.decodeEvidence(doc.id);
        this.refreshChroniclesStats();
        this.renderChroniclesDocs();
      });
    }

    const btnCustody = document.getElementById('btn-change-custody');
    if (btnCustody) {
      btnCustody.addEventListener('click', () => {
        this.click();
        this.showCustodyModal(doc.id, () => {
          this.refreshChroniclesStats();
          this.renderChroniclesDocs();
        });
      });
    }
  }

  // Sơ đồ liên kết điều tra — bảng hồ sơ gỗ tối & chỉ đỏ nối chứng từ
  renderChroniclesGraph() {
    const canvas = document.getElementById('investigation-graph-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Nền bảng hồ sơ than ấm + lưới thước đo kiến trúc tinh tế
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, width * 0.65);
    bgGrad.addColorStop(0, '#181512');
    bgGrad.addColorStop(1, '#0d0c0a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(200, 155, 60, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Khung viền kẻ chỉ đồng cổ
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.22)';
    ctx.strokeRect(14, 14, width - 28, height - 28);

    const inv = window.investigationManager;

    const nodes = [
      { id: 'core', label: 'HUYẾT ÁN HỌ PHÓ', sub: 'TRUNG TÂM HỒ SƠ', type: 'core', x: width / 2, y: height / 2 - 14, w: 174, h: 58, accent: '#a63232' },
      { id: 'danempho', label: 'ĐÀN EM HỌ PHÓ', sub: 'NHÂN CHỨNG', type: 'char', x: 155, y: 112, w: 156, h: 48, accent: '#6b9ab8' },
      { id: 'dunghai', label: 'PHÓ DUNG HẢI', sub: 'KẺ LƯU ĐÀY', type: 'char', x: 155, y: 392, w: 156, h: 48, accent: '#6e9a63' },
      { id: 'hoanganh', label: 'HOÀNG ANH', sub: 'TRẤN SƠN HÀ', type: 'char', x: 865, y: 112, w: 156, h: 48, accent: '#c89b3c' },
      { id: 'huavudai', label: 'HỨA VŨ ĐẠI', sub: 'MẠNG LƯỚI NGẦM', type: 'char', x: 865, y: 392, w: 156, h: 48, accent: '#a63232' },
      { id: 'DOC_PHOTO_FAMILY', label: 'Ảnh Cũ Cào Mặt', type: 'doc', x: 385, y: 88, w: 146, h: 40, accent: '#c89b3c' },
      { id: 'DOC_EXPULSION_ORDER', label: 'Lệnh Khai Trừ', type: 'doc', x: 320, y: 248, w: 140, h: 40, accent: '#a63232' },
      { id: 'DOC_LETTER_TORN', label: 'Thư Mật Rách', type: 'doc', x: 375, y: 422, w: 140, h: 40, accent: '#b86e7a' },
      { id: 'DOC_AUDIO_DANEMPHO', label: 'Băng Ghi Âm', type: 'doc', x: 645, y: 88, w: 140, h: 40, accent: '#6b9ab8' },
      { id: 'DOC_RESOURCE_MAP', label: 'Mạch Đất Hiếm', type: 'doc', x: 700, y: 248, w: 142, h: 40, accent: '#6e9a63' },
      { id: 'DOC_CIPHER_CORE', label: 'Hạch Tâm Lượng Tử', type: 'doc', x: 635, y: 422, w: 156, h: 40, accent: '#9d7ab8' }
    ];

    const links = [
      { from: 'core', to: 'danempho', style: 'brass' },
      { from: 'core', to: 'dunghai', style: 'brass' },
      { from: 'core', to: 'hoanganh', style: 'brass' },
      { from: 'danempho', to: 'DOC_EXPULSION_ORDER', style: 'thread' },
      { from: 'dunghai', to: 'DOC_EXPULSION_ORDER', style: 'red_dash' },
      { from: 'danempho', to: 'huavudai', style: 'red_dash' },
      { from: 'huavudai', to: 'DOC_LETTER_TORN', style: 'thread' },
      { from: 'hoanganh', to: 'DOC_RESOURCE_MAP', style: 'brass' },
      { from: 'danempho', to: 'DOC_AUDIO_DANEMPHO', style: 'thread' },
      { from: 'core', to: 'DOC_PHOTO_FAMILY', style: 'brass' },
      { from: 'core', to: 'DOC_CIPHER_CORE', style: 'thread' }
    ];

    links.forEach(l => {
      const n1 = nodes.find(n => n.id === l.from);
      const n2 = nodes.find(n => n.id === l.to);
      if (!n1 || !n2) return;
      const docNode = n1.type === 'doc' ? n1 : (n2.type === 'doc' ? n2 : null);
      const isFound = docNode ? inv.isFound(docNode.id) : true;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(n1.x, n1.y);
      ctx.lineTo(n2.x, n2.y);

      if (l.style === 'red_dash') {
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = isFound ? 'rgba(180, 62, 62, 0.72)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1.6;
      } else if (l.style === 'brass') {
        ctx.strokeStyle = isFound ? 'rgba(200, 155, 60, 0.52)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = isFound ? 1.8 : 1;
      } else {
        ctx.strokeStyle = isFound ? 'rgba(155, 146, 132, 0.48)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = isFound ? 1.5 : 1;
      }
      ctx.stroke();
      ctx.restore();
    });

    nodes.forEach(n => {
      const isDoc = n.type === 'doc';
      const isFound = isDoc ? inv.isFound(n.id) : true;
      const isDecoded = isDoc ? inv.isDecoded(n.id) : false;

      const x0 = n.x - n.w / 2;
      const y0 = n.y - n.h / 2;

      ctx.save();
      ctx.fillStyle = !isFound ? '#141311' : (n.type === 'core' ? '#231414' : '#1b1814');
      ctx.strokeStyle = !isFound ? 'rgba(255, 255, 255, 0.12)' : (isDecoded ? '#4a8f6a' : n.accent);
      ctx.lineWidth = n.type === 'core' ? 2 : (isDecoded ? 1.8 : 1.2);
      ctx.beginPath();
      ctx.roundRect(x0, y0, n.w, n.h, 5);
      ctx.fill();
      ctx.stroke();

      // Dải màu nhận diện ở mép trái thẻ hồ sơ
      if (isFound) {
        ctx.fillStyle = isDecoded ? '#4a8f6a' : n.accent;
        ctx.fillRect(x0, y0 + 5, 3.5, n.h - 10);
      }

      // Đinh ghim đồng cổ phía trên thẻ
      ctx.fillStyle = isFound ? '#c89b3c' : '#4b4740';
      ctx.beginPath();
      ctx.arc(n.x, y0 + 5, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (n.sub) {
        ctx.fillStyle = n.accent;
        ctx.font = '700 9px Montserrat, sans-serif';
        ctx.fillText(n.sub, n.x, n.y - 9);
        ctx.fillStyle = '#ebe3d5';
        ctx.font = n.type === 'core' ? '800 13px Cinzel, Montserrat, sans-serif' : '700 12px Montserrat, sans-serif';
        ctx.fillText(n.label, n.x, n.y + 8);
      } else {
        ctx.fillStyle = isFound ? '#ebe3d5' : '#6c655b';
        ctx.font = '700 11.5px Montserrat, sans-serif';
        ctx.fillText(isFound ? n.label : 'CHƯA KHÁM PHÁ', n.x, n.y + 1);
      }

      if (isDecoded) {
        ctx.fillStyle = '#5fb384';
        ctx.font = '800 9px Montserrat, sans-serif';
        ctx.fillText('ĐÃ GIẢI MÃ', n.x, y0 + n.h + 12);
      }

      ctx.restore();
    });
  }

  // Ba câu hỏi trung tâm được mở khóa theo tiến trình
  renderChroniclesQuestions() {
    const container = document.getElementById('chronicles-questions-content');
    if (!container) return;

    const inv = window.investigationManager;
    const sm = window.saveManager;

    // Tiến trình trả lời từng câu hỏi
    const q1Docs = ['DOC_PHOTO_FAMILY', 'DOC_MINUTES_CLAN'];
    const q1Solved = q1Docs.some(id => inv.isDecoded(id));

    const q2Docs = ['DOC_EXPULSION_ORDER', 'DOC_LETTER_TORN'];
    const q2Solved = q2Docs.some(id => inv.isDecoded(id));

    const q3Docs = ['DOC_AUDIO_DANEMPHO', 'DOC_RESOURCE_MAP', 'DOC_CIPHER_CORE'];
    const q3Solved = q3Docs.some(id => inv.isDecoded(id));

    container.innerHTML = `
      <div class="questions-header">
        <h3>BA CÂU HỎI TRUNG TÂM CỦA HUYẾT ÁN</h3>
        <p>Hồ sơ điều tra dần giải mã từng lớp sự thật. Mỗi tài liệu mới có thể làm thay đổi cách hiểu của bạn.</p>
      </div>

      <div class="question-card ${q1Solved ? 'solved' : 'unsolved'}">
        <div class="q-card-head">
          <span class="q-number">CÂU HỎI 1</span>
          <h4>AI THỰC SỰ ĐÃ CHẾT, BIẾN MẤT HOẶC BỊ XÓA TÊN KHỎI GIA PHẢ?</h4>
          <span class="q-status-badge">${q1Solved ? 'ĐÃ CÓ LỜI GIẢI MÃ' : 'CHƯA ĐỦ BẰNG CHỨNG'}</span>
        </div>
        <div class="q-card-body">
          ${q1Solved ? `
            <p class="q-answer"><strong>SỰ THẬT TÌM THẤY:</strong> Người bị xoá mặt trong ảnh cũ và gạch tên khỏi toàn bộ tài liệu chính thức là cố Tộc Trưởng đời thứ ba: <strong>Phó Khắc Nghiệp</strong> — người anh cả của dòng họ, người bảo hộ đầu tiên của Thập Vạn Đại Sơn. Sự biến mất của ông không phải tai nạn mà là một vụ mưu sát có tính toán nhằm tranh đoạt vi mạch lượng tử.</p>
          ` : `
            <p class="q-locked-hint">Hãy thu thập và giải mã <em>Bức Ảnh Tổ Đình Bị Rạch Mặt</em> (Màn 1) hoặc <em>Biên Bản Hỏi Cung</em> (Màn 6) để tìm ra danh tính thực sự của người bị xóa tên.</p>
          `}
        </div>
      </div>

      <div class="question-card ${q2Solved ? 'solved' : 'unsolved'}">
        <div class="q-card-head">
          <span class="q-number">CÂU HỎI 2</span>
          <h4>VÌ SAO PHÓ DUNG HẢI BỊ KHAI TRỪ — QUYẾT ĐỊNH ĐÓ CÓ HỢP PHÁP?</h4>
          <span class="q-status-badge">${q2Solved ? 'ĐÃ CÓ LỜI GIẢI MÃ' : 'CHƯA ĐỦ BẰNG CHỨNG'}</span>
        </div>
        <div class="q-card-body">
          ${q2Solved ? `
            <p class="q-answer"><strong>SỰ THẬT TÌM THẤY:</strong> Lệnh khai trừ Phó Dung Hải hoàn toàn là một <strong>bản án ngụy tạo được lập sẵn từ trước</strong>. Dung Hải bị biến thành con dê tế thần để che đậy vụ thỏa thuận ngầm giữa Đàn Em Họ Phó và Hứa Vũ Đại. Bảy năm lưu đày ở Hắc Long Giang là cái giá Dung Hải phải trả cho việc từ chối tham gia che giấu hạch tâm.</p>
          ` : `
            <p class="q-locked-hint">Hãy thu thập và phân tích pháp y <em>Văn Bản Khai Trừ Phó Dung Hải</em> (Màn 3) hoặc <em>Bức Thư Mật Tô Châu</em> (Màn 4) để phơi bày ngày tháng bị sửa đổi.</p>
          `}
        </div>
      </div>

      <div class="question-card ${q3Solved ? 'solved' : 'unsolved'}">
        <div class="q-card-head">
          <span class="q-number">CÂU HỎI 3</span>
          <h4>AI TẠO RA HỒ SƠ NÀY VÀ MỤC ĐÍCH THẬT SỰ LÀ GÌ?</h4>
          <span class="q-status-badge">${q3Solved ? 'ĐÃ CÓ LỜI GIẢI MÃ' : 'CHƯA ĐỦ BẰNG CHỨNG'}</span>
        </div>
        <div class="q-card-body">
          ${q3Solved ? `
            <p class="q-answer"><strong>SỰ THẬT TÌM THẤY:</strong> Người tạo ra hệ thống phân loại hồ sơ này chính là <strong>Đàn Em Họ Phó</strong>. Động cơ của Đàn Em Họ Phó không phải thuần túy là lòng tham cá nhân, mà là một nỗ lực tuyệt vọng nhằm ngăn chặn gia tộc bị hủy diệt bởi các thế lực Triệu — Ngô, đồng thời tự dằn vặt vì số tiền 50 triệu USD ông đã bí mật bán thông tin để cứu nguy tài chính cho họ Phó 7 năm trước.</p>
          ` : `
            <p class="q-locked-hint">Hãy tìm kiếm <em>Băng Ghi Âm Tần Số Riêng</em> (Màn 7), <em>Bản Đồ Thập Vạn Đại Sơn</em> (Màn 8) hoặc <em>Hạch Tâm Lượng Tử</em> (Màn 10) để giải mã toàn bộ bức tranh động cơ của Đàn Em Họ Phó.</p>
          `}
        </div>
      </div>
    `;
  }

  renderFlashbackTab() {
    const reqStatus = document.getElementById('fb-req-status');
    const sm = window.saveManager;

    const done = !!(sm && sm.isMissionDone('flashback_dunghai'));
    const unlocked = !!(sm && typeof sm.isCharacterUnlocked === 'function' && sm.isCharacterUnlocked('dunghai'));
    const choiceMap = {
      take_core_draft: 'Cứu bản sao Hạch Tâm Vi Mạch',
      burn_logs: 'Phóng hỏa đốt máy chủ giám sát',
      leave_curse: 'Để lại Huyết Thư cảnh báo Hoàng Anh'
    };
    const rawChoices = (sm && Array.isArray(sm.data.flashbackChoices)) ? sm.data.flashbackChoices : [];
    const choiceText = rawChoices.length
      ? [...new Set(rawChoices)].map(c => choiceMap[c] || c).join(' · ')
      : 'Chưa ghi nhận';

    if (reqStatus) {
      reqStatus.innerHTML = `
        <div class="req-item ${done ? 'done' : ''}">
          <span>Tiến độ hồi ức:</span>
          <strong>${done ? 'Đã hoàn thành (Có thể tái hiện)' : 'Sẵn sàng thâm nhập'}</strong>
        </div>
        <div class="req-item ${unlocked ? 'done' : ''}">
          <span>Phó Dung Hải:</span>
          <strong>${unlocked ? 'Đã mở khóa nhân vật & đồng minh' : 'Mở khóa sau khi thoát khỏi Tổ Đình'}</strong>
        </div>
        <div class="req-item">
          <span>Quyết định quá khứ:</span>
          <strong>${choiceText}</strong>
        </div>
      `;
    }
  }

  renderChroniclesEpilogues() {
    const container = document.getElementById('chronicles-epilogues-content');
    if (!container) return;

    const sm = window.saveManager;
    const unlockedEndings = (sm && sm.data.endings) || [];
    const allEndings = (window.STORY_META && window.STORY_META.endings) || [];

    container.innerHTML = `
      <div class="epilogues-header">
        <h3>HẬU TRUYỆN BỐN GIA TỘC & CÁC KẾT THÚC ĐÃ MỞ (${unlockedEndings.length}/${allEndings.length})</h3>
        <p>Mỗi kết thúc bạn đạt được phản ánh một diện mạo khác nhau của lịch sử họ Phó và Thập Vạn Đại Sơn.</p>
      </div>

      <div class="epilogues-grid">
        ${allEndings.map(e => {
          const isUnlocked = unlockedEndings.includes(e.id);
          return `
            <div class="ending-archive-card ${isUnlocked ? 'unlocked' : 'locked'}">
              <div class="ending-card-top">
                <span class="ending-tag">${isUnlocked ? 'ĐÃ ĐẠT' : 'CHƯA MỞ KHÓA'}</span>
                <h4>${e.name}</h4>
              </div>
              <p class="ending-archive-tagline"><em>${e.tagline}</em></p>
              ${isUnlocked ? `
                <div class="ending-archive-scene"><p>${e.scene}</p></div>
                <div class="ending-archive-quote"><small>${e.quote}</small></div>
                ${e.epilogues ? `
                  <div class="ending-char-fates">
                    <h5>HẬU VẬN NHÂN VẬT:</h5>
                    <div class="fate-row"><strong>Phó Dung Hải:</strong> ${e.epilogues.dunghai}</div>
                    <div class="fate-row"><strong>Phó Đặng Hoàng Anh:</strong> ${e.epilogues.hoanganh}</div>
                    <div class="fate-row"><strong>Đàn Em Họ Phó:</strong> ${e.epilogues.danempho}</div>
                    <div class="fate-row"><strong>Gia Tộc Họ Phó:</strong> ${e.epilogues.pho_clan}</div>
                  </div>
                ` : ''}
              ` : `
                <div class="ending-locked-desc">
                  <p><strong>Điều kiện:</strong> ${e.conditionText}</p>
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // Hộp thoại quyết định quyền nắm giữ bằng chứng (Evidence Custody)
  showCustodyModal(docId, onDone) {
    const inv = window.investigationManager;
    const doc = inv ? inv.docs[docId] : null;
    if (!doc || !this.custodyModal) {
      if (onDone) onDone();
      return;
    }

    this._custodyWasPlaying = window.game && (window.game.state === 'PLAYING');
    this._custodyOnDone = onDone || null;

    if (this._custodyWasPlaying) {
      window.game.state = 'PAUSED';
    }

    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }

    const titleEl = document.getElementById('custody-doc-title');
    const descEl = document.getElementById('custody-doc-desc');
    const optionsEl = document.getElementById('custody-options');

    if (titleEl) titleEl.textContent = doc.title;
    if (descEl) descEl.textContent = `Bạn đang nắm giữ: ${doc.typeName}. Bạn muốn xử lý bằng chứng này như thế nào?`;

    if (optionsEl) {
      optionsEl.innerHTML = `
        <button class="custody-btn" data-act="keep">
          <div class="c-btn-title">1. GIỮ LẠI TRONG HỒ SƠ CÁ NHÂN</div>
          <div class="c-btn-desc">Bảo toàn khả năng sử dụng và đối chất trong tương lai. Không làm lộ thông tin cho bất kỳ ai.</div>
        </button>

        <button class="custody-btn" data-act="handover" data-target="danempho">
          <div class="c-btn-title">2. GIAO CHO ĐÀN EM HỌ PHÓ</div>
          <div class="c-btn-desc">Đàn Em Họ Phó sẽ giải mã ngay bằng máy chủ AI và cung cấp intel, nhưng anh ta sẽ kiểm soát thông tin.</div>
        </button>

        <button class="custody-btn" data-act="handover" data-target="dunghai">
          <div class="c-btn-title">3. GIAO CHO PHÓ DUNG HẢI</div>
          <div class="c-btn-desc">Giúp Dung Hải có bằng chứng minh oan và hỗ trợ chiến đấu, nhưng làm Đàn Em Họ Phó cảnh giác.</div>
        </button>

        <button class="custody-btn" data-act="handover" data-target="hoanganh">
          <div class="c-btn-title">4. GIAO CHO PHÓ ĐẶNG HOÀNG ANH</div>
          <div class="c-btn-desc">Tôn trọng di nguyện bảo vệ Thập Vạn Đại Sơn. Hoàng Anh sẵn sàng chi viện trong trận boss.</div>
        </button>

        <button class="custody-btn" data-act="public">
          <div class="c-btn-title">5. CÔNG KHAI TRƯỚC CÁC GIA TỘC</div>
          <div class="c-btn-desc">Phơi bày sự thật ra ánh sáng. Minh bạch hóa lịch sử nhưng làm sụp đổ các thế liên minh ngầm.</div>
        </button>

        <button class="custody-btn danger-btn" data-act="destroy">
          <div class="c-btn-title">6. TIÊU HỦY VẬT CHỨNG</div>
          <div class="c-btn-desc">Đốt bỏ tài liệu để che giấu tội lỗi hoặc bảo vệ người thân, nhưng xóa bỏ cơ hội minh oan vĩnh viễn.</div>
        </button>
      `;

      const btns = optionsEl.querySelectorAll('.custody-btn');
      btns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.click();
          const act = btn.getAttribute('data-act');
          const target = btn.getAttribute('data-target');
          if (inv) {
            inv.handleEvidenceCustody(docId, act, target);
          }
          this.closeCustodyModal();
        });
      });
    }

    this.custodyModal.classList.remove('hidden');
  }

  // Đóng an toàn modal xử lý bằng chứng và khôi phục game loop
  closeCustodyModal() {
    if (!this.custodyModal) return;
    this.custodyModal.classList.add('hidden');

    if (this._custodyWasPlaying && window.game && window.game.state === 'PAUSED') {
      window.game.state = 'PLAYING';
      this._custodyWasPlaying = false;
    }

    if (window.input && typeof window.input.clearAll === 'function') {
      window.input.clearAll();
    }

    if (this._custodyOnDone) {
      const cb = this._custodyOnDone;
      this._custodyOnDone = null;
      try { cb(); } catch (err) { console.error(err); }
    }
  }
}

window.MenuManagerChronicles = MenuManagerChronicles;
