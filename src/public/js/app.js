/**
 * WhatsApp Smart Broadcaster - Main UI Application Controller
 */

// Global App State
const state = {
  activeTab: 'broadcast',
  whatsappStatus: 'disconnected',
  whatsappUser: null,
  contacts: [],
  selectedMedia: null,
  templates: [],
  settings: {
    minDelay: 5,
    maxDelay: 12,
    typingDuration: 3,
    enableBatchRest: true,
    batchSize: 20,
    batchRestDuration: 45
  },
  broadcastState: {
    status: 'idle',
    stats: { total: 0, sent: 0, failed: 0, pending: 0 }
  }
};

// ==========================================================================
// INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // Setup Tab Navigation
  setupTabs();

  // Setup Message Textarea Listeners (Char Counter & Spintax Preview)
  setupMessageInput();

  // Setup Drag & Drop for Media
  setupMediaDragDrop();

  // Fetch Initial Data
  fetchInitialData();
});

function fetchInitialData() {
  fetchSettings();
  fetchTemplates();
  fetchCampaignHistory();
}

// ==========================================================================
// TAB NAVIGATION
// ==========================================================================
function setupTabs() {
  document.querySelectorAll('.sidebar-nav .nav-item').forEach((button) => {
    button.addEventListener('click', () => {
      const tabId = button.getAttribute('data-tab');
      switchTab(tabId);
    });
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;

  // Update nav buttons
  document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
  });

  // Update tab panes
  document.querySelectorAll('.tab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `tab-${tabId}`);
  });

  // Update Page Title
  const titles = {
    broadcast: { title: 'Kirim Pesan Massal', subtitle: 'Kirim pesan WhatsApp dengan foto, dokumen PDF, dan sistem anti-banned' },
    contacts: { title: 'Manajemen Kontak & File', subtitle: 'Import daftar nomor dari file Excel, CSV, atau masukkan manual' },
    templates: { title: 'Template Pesan', subtitle: 'Koleksi pesan tersimpan dan template promosi rutin' },
    history: { title: 'Riwayat & Laporan Kampanye', subtitle: 'Rekapitulasi log pengiriman pesan broadcast yang telah dilakukan' },
    settings: { title: 'Proteksi Anti-Bot & Banned', subtitle: 'Atur jeda waktu alami dan simulasi ketikan manusia' },
    device: { title: 'Perangkat WhatsApp', subtitle: 'Status sambungan WhatsApp Web Multi-Device dan QR Code' }
  };

  const info = titles[tabId] || titles.broadcast;
  document.getElementById('pageTitle').textContent = info.title;
  document.getElementById('pageSubtitle').textContent = info.subtitle;

  // Re-initialize icons in active tab
  lucide.createIcons();
}

function switchImportSubtab(subtabId) {
  document.querySelectorAll('.subtab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick').includes(subtabId));
  });

  document.querySelectorAll('.import-subtab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `subtab-${subtabId}`);
  });
}

// ==========================================================================
// WHATSAPP CONNECTION & QR UI
// ==========================================================================
window.updateWhatsAppUI = function (data) {
  state.whatsappStatus = data.status;
  state.whatsappUser = data.user;

  const miniStatusIndicator = document.getElementById('miniStatusIndicator');
  const miniDeviceTitle = document.getElementById('miniDeviceTitle');
  const miniDevicePhone = document.getElementById('miniDevicePhone');
  const sidebarStatusDot = document.getElementById('sidebarStatusDot');

  const topbarDeviceBtn = document.getElementById('topbarDeviceBtn');
  const topbarStatusPulse = document.getElementById('topbarStatusPulse');
  const topbarDeviceStatus = document.getElementById('topbarDeviceStatus');

  const deviceStateQr = document.getElementById('deviceStateQr');
  const deviceStateConnected = document.getElementById('deviceStateConnected');
  const qrLoadingSpinner = document.getElementById('qrLoadingSpinner');
  const qrCodeImage = document.getElementById('qrCodeImage');

  const deviceUserName = document.getElementById('deviceUserName');
  const deviceUserPhone = document.getElementById('deviceUserPhone');

  if (data.status === 'connected' && data.user) {
    // Connected state
    sidebarStatusDot.className = 'status-dot connected';
    miniStatusIndicator.className = 'device-status-indicator connected';
    miniDeviceTitle.textContent = data.user.name || 'WhatsApp Terhubung';
    miniDevicePhone.textContent = `+${data.user.phone}`;

    topbarStatusPulse.className = 'status-pulse connected';
    topbarDeviceStatus.textContent = `+${data.user.phone} (Aktif)`;

    deviceStateQr.style.display = 'none';
    deviceStateConnected.style.display = 'flex';
    deviceUserName.textContent = data.user.name || 'WhatsApp User';
    deviceUserPhone.textContent = `+${data.user.phone}`;
  } else if (data.status === 'qr_ready' && data.qr) {
    // QR Code ready
    sidebarStatusDot.className = 'status-dot';
    miniStatusIndicator.className = 'device-status-indicator';
    miniDeviceTitle.textContent = 'Scan QR Code';
    miniDevicePhone.textContent = 'Menunggu scan HP';

    topbarStatusPulse.className = 'status-pulse';
    topbarDeviceStatus.textContent = 'Scan QR Code';

    deviceStateQr.style.display = 'flex';
    deviceStateConnected.style.display = 'none';
    qrLoadingSpinner.style.display = 'none';
    qrCodeImage.style.display = 'block';
    qrCodeImage.src = data.qr;
  } else {
    // Connecting / Disconnected
    sidebarStatusDot.className = 'status-dot';
    miniStatusIndicator.className = 'device-status-indicator';
    miniDeviceTitle.textContent = 'Menghubungkan...';
    miniDevicePhone.textContent = 'Menyiapkan sesi';

    topbarStatusPulse.className = 'status-pulse';
    topbarDeviceStatus.textContent = 'Menghubungkan...';

    deviceStateQr.style.display = 'flex';
    deviceStateConnected.style.display = 'none';
    qrLoadingSpinner.style.display = 'flex';
    qrCodeImage.style.display = 'none';
  }
};

async function logoutWhatsApp() {
  if (!confirm('Apakah Anda yakin ingin keluar dari akun WhatsApp ini? Anda harus scan QR code lagi untuk masuk kembali.')) {
    return;
  }

  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    const result = await res.json();
    if (result.success) {
      showToast('Berhasil keluar dari WhatsApp.', 'success');
      switchTab('device');
    }
  } catch (error) {
    showToast('Gagal logout: ' + error.message, 'error');
  }
}

async function requestQrRefresh() {
  try {
    showToast('Mereset koneksi dan meminta QR code baru...', 'info');
    await fetch('/api/auth/reconnect', { method: 'POST' });
  } catch (error) {
    showToast('Gagal memuat ulang QR: ' + error.message, 'error');
  }
}

// ==========================================================================
// MESSAGE COMPOSER, SPINTAX, & VARIABLES
// ==========================================================================
function setupMessageInput() {
  const textarea = document.getElementById('messageContent');
  const charCounter = document.getElementById('charCounter');

  textarea.addEventListener('input', () => {
    charCounter.textContent = `${textarea.value.length} karakter`;
    updateLivePreview();
  });
}

function insertVariable(varName) {
  const textarea = document.getElementById('messageContent');
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;

  textarea.value = text.substring(0, start) + varName + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + varName.length;

  document.getElementById('charCounter').textContent = `${textarea.value.length} karakter`;
  updateLivePreview();
}

function insertSpintax() {
  insertVariable('{Halo|Hai|Selamat pagi}');
}

function resolveSpintaxText(text) {
  const spintaxRegex = /\{([^{}]+)\}/g;
  let matches;
  let resolved = text;
  while ((matches = spintaxRegex.exec(resolved)) !== null) {
    const choices = matches[1].split('|');
    const randomChoice = choices[Math.floor(Math.random() * choices.length)].trim();
    resolved = resolved.replace(matches[0], randomChoice);
    spintaxRegex.lastIndex = 0;
  }
  return resolved;
}

function updateLivePreview() {
  const rawText = document.getElementById('messageContent').value;
  const previewBox = document.getElementById('liveMessagePreview');

  if (!rawText.trim()) {
    previewBox.innerHTML = '<em>Ketik pesan di atas untuk melihat simulasi hasil ke penerima...</em>';
    return;
  }

  // Sample mock contact for preview
  const sampleContact = state.contacts.length > 0 ? state.contacts[0] : { name: 'Budi Santoso', phone: '08123456789' };

  let preview = rawText;
  preview = preview.replace(/\{nama\}|\{name\}/gi, sampleContact.name || 'Budi Santoso');
  preview = preview.replace(/\{nomor\}|\{phone\}|\{no_hp\}/gi, sampleContact.phone || '08123456789');
  preview = resolveSpintaxText(preview);

  previewBox.textContent = preview;
}

// ==========================================================================
// MEDIA ATTACHMENTS HANDLING
// ==========================================================================
function setupMediaDragDrop() {
  const dropzone = document.getElementById('mediaDropzone');

  ['dragenter', 'dragover'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleMediaFile(e.dataTransfer.files[0]);
    }
  });
}

function handleMediaSelected(event) {
  if (event.target.files && event.target.files.length > 0) {
    handleMediaFile(event.target.files[0]);
  }
}

function handleMediaFile(file) {
  state.selectedMedia = file;

  const dropzoneEmpty = document.getElementById('dropzoneEmpty');
  const dropzonePreview = document.getElementById('dropzonePreview');
  const previewThumbWrap = document.getElementById('previewThumbWrap');
  const previewFileName = document.getElementById('previewFileName');
  const previewFileSize = document.getElementById('previewFileSize');

  dropzoneEmpty.style.display = 'none';
  dropzonePreview.style.display = 'flex';

  previewFileName.textContent = file.name;
  previewFileSize.textContent = formatBytes(file.size);

  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = (e) => {
      previewThumbWrap.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
    };
    reader.readAsDataURL(file);
  } else if (file.type.includes('pdf')) {
    previewThumbWrap.innerHTML = `<i data-lucide="file-text" style="color:#f43f5e;"></i>`;
  } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
    previewThumbWrap.innerHTML = `<i data-lucide="file-spreadsheet" style="color:#10b981;"></i>`;
  } else {
    previewThumbWrap.innerHTML = `<i data-lucide="file" style="color:#06b6d4;"></i>`;
  }

  lucide.createIcons();
}

function removeSelectedMedia() {
  state.selectedMedia = null;
  document.getElementById('mediaInput').value = '';
  document.getElementById('dropzoneEmpty').style.display = 'flex';
  document.getElementById('dropzonePreview').style.display = 'none';
}

function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// ==========================================================================
// CONTACT MANAGEMENT & IMPORT (EXCEL / MANUAL)
// ==========================================================================
async function handleExcelFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  try {
    showToast('Memproses file spreadsheet...', 'info');
    const res = await fetch('/api/contacts/upload', {
      method: 'POST',
      body: formData
    });

    const result = await res.json();
    if (result.success) {
      state.contacts = result.data.contacts;
      renderContactsTable();
      updateContactsBadges(result.data.summary);
      showToast(result.message, 'success');
      updateComposerContactsSummary();
    } else {
      showToast('Gagal memproses file: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('Error uploading spreadsheet: ' + error.message, 'error');
  } finally {
    event.target.value = '';
  }
}

async function parseManualContacts() {
  const rawText = document.getElementById('manualContactText').value;
  if (!rawText.trim()) {
    showToast('Harap masukkan nomor kontak terlebih dahulu.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/contacts/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawText })
    });

    const result = await res.json();
    if (result.success) {
      state.contacts = result.data.contacts;
      renderContactsTable();
      updateContactsBadges(result.data.summary);
      showToast(result.message, 'success');
      updateComposerContactsSummary();
    } else {
      showToast('Gagal memproses nomor: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('Error: ' + error.message, 'error');
  }
}

function renderContactsTable(listToRender = null) {
  const contacts = listToRender || state.contacts;
  const tbody = document.getElementById('contactsTableBody');
  const countEl = document.getElementById('totalContactsCount');
  const sidebarCount = document.getElementById('sidebarContactCount');

  countEl.textContent = state.contacts.length;
  sidebarCount.textContent = state.contacts.length;

  if (contacts.length === 0) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="5" class="text-center">Belum ada kontak. Silakan upload file Excel atau input manual.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = contacts
    .map(
      (c, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><strong>${escapeHtml(c.name || 'Pelanggan')}</strong></td>
      <td>${escapeHtml(c.phone)}</td>
      <td><span class="badge badge-success">${escapeHtml(c.phone)}@s.whatsapp.net</span></td>
      <td>
        <button type="button" class="btn-danger btn-sm" onclick="removeSingleContact(${index})">
          <i data-lucide="trash"></i>
        </button>
      </td>
    </tr>
  `
    )
    .join('');

  lucide.createIcons();
}

function removeSingleContact(index) {
  state.contacts.splice(index, 1);
  renderContactsTable();
  updateComposerContactsSummary();
}

function clearAllContacts() {
  if (state.contacts.length === 0) return;
  if (confirm('Apakah Anda yakin ingin menghapus semua daftar kontak?')) {
    state.contacts = [];
    renderContactsTable();
    updateContactsBadges({ valid: 0, duplicates: 0, invalid: 0 });
    updateComposerContactsSummary();
    showToast('Daftar kontak dikosongkan.', 'info');
  }
}

function updateContactsBadges(summary) {
  document.getElementById('validContactCount').textContent = summary.valid || 0;
  document.getElementById('duplicateContactCount').textContent = summary.duplicates || 0;
  document.getElementById('invalidContactCount').textContent = summary.invalid || 0;
}

function filterContactsTable() {
  const query = document.getElementById('contactSearchInput').value.toLowerCase();
  if (!query) {
    renderContactsTable();
    return;
  }

  const filtered = state.contacts.filter(
    (c) => (c.name && c.name.toLowerCase().includes(query)) || (c.phone && c.phone.includes(query))
  );

  renderContactsTable(filtered);
}

function useContactsInBroadcast() {
  if (state.contacts.length === 0) {
    showToast('Belum ada kontak valid untuk digunakan.', 'error');
    return;
  }
  updateComposerContactsSummary();
  switchTab('broadcast');
  showToast(`${state.contacts.length} kontak terpilih untuk broadcast.`, 'success');
}

function updateComposerContactsSummary() {
  const summaryEl = document.getElementById('composerContactSummary');
  const detailEl = document.getElementById('composerContactDetail');

  if (state.contacts.length > 0) {
    summaryEl.textContent = `${state.contacts.length} Kontak Siap Menerima Broadcast`;
    detailEl.textContent = `Target: ${state.contacts[0].name || 'Pelanggan'} dan ${state.contacts.length - 1} penerima lainnya`;
  } else {
    summaryEl.textContent = 'Belum ada kontak dipilih';
    detailEl.textContent = 'Silakan import Excel atau masukkan nomor';
  }
}

function downloadSampleExcel(e) {
  e.preventDefault();
  // Generate CSV data format
  const csvContent =
    'data:text/csv;charset=utf-8,' +
    'nama,phone,kota,keterangan\n' +
    'Budi Santoso,081234567890,Jakarta,Customer VIP\n' +
    'Siti Aminah,089876543210,Surabaya,Member Baru\n' +
    'Hendra Kurniawan,+6281311223344,Bandung,Follow Up';

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', 'contoh_format_kontak_broadcast.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ==========================================================================
// BROADCAST ORCHESTRATION & MONITORING
// ==========================================================================
async function startBroadcast() {
  if (state.whatsappStatus !== 'connected') {
    showToast('WhatsApp belum terhubung! Silakan scan QR code terlebih dahulu.', 'error');
    switchTab('device');
    return;
  }

  if (state.contacts.length === 0) {
    showToast('Daftar kontak masih kosong! Silakan import kontak terlebih dahulu.', 'error');
    switchTab('contacts');
    return;
  }

  const message = document.getElementById('messageContent').value.trim();
  const campaignName = document.getElementById('campaignName').value.trim();

  if (!message && !state.selectedMedia) {
    showToast('Harap tulis isi pesan atau sertakan lampiran media.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('contacts', JSON.stringify(state.contacts));
  formData.append('message', message);
  formData.append('campaignName', campaignName);
  formData.append('settings', JSON.stringify(state.settings));

  if (state.selectedMedia) {
    formData.append('media', state.selectedMedia);
  }

  try {
    const btn = document.getElementById('btnStartBroadcast');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px;display:inline-block;"></span> Memulai...`;

    const res = await fetch('/api/broadcast/start', {
      method: 'POST',
      body: formData
    });

    const result = await res.json();
    if (result.success) {
      showToast('Broadcast berhasil dimulai!', 'success');
      document.getElementById('monitorCard').scrollIntoView({ behavior: 'smooth' });
    } else {
      showToast('Gagal memulai broadcast: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('Error: ' + error.message, 'error');
  } finally {
    const btn = document.getElementById('btnStartBroadcast');
    btn.disabled = false;
    btn.innerHTML = `<i data-lucide="send"></i><span>Mulai Kirim Broadcast</span>`;
    lucide.createIcons();
  }
}

async function pauseBroadcast() {
  try {
    await fetch('/api/broadcast/pause', { method: 'POST' });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function resumeBroadcast() {
  try {
    await fetch('/api/broadcast/resume', { method: 'POST' });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function stopBroadcast() {
  if (confirm('Apakah Anda yakin ingin menghentikan siaran broadcast saat ini?')) {
    try {
      await fetch('/api/broadcast/stop', { method: 'POST' });
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
}

window.updateBroadcastUI = function (data) {
  state.broadcastState = data;

  const monitorStatusSubtitle = document.getElementById('monitorStatusSubtitle');
  const broadcastControls = document.getElementById('broadcastControls');
  const btnPause = document.getElementById('btnPauseBroadcast');
  const btnResume = document.getElementById('btnResumeBroadcast');
  const btnStart = document.getElementById('btnStartBroadcast');

  const statTotal = document.getElementById('statTotal');
  const statSent = document.getElementById('statSent');
  const statFailed = document.getElementById('statFailed');
  const statPending = document.getElementById('statPending');
  const progressBar = document.getElementById('progressBar');
  const progressPercent = document.getElementById('progressPercent');

  // Stats Counters
  statTotal.textContent = data.stats.total || 0;
  statSent.textContent = data.stats.sent || 0;
  statFailed.textContent = data.stats.failed || 0;
  statPending.textContent = data.stats.pending || 0;

  // Percentage
  const percent = data.stats.total > 0 ? Math.round(((data.stats.sent + data.stats.failed) / data.stats.total) * 100) : 0;
  progressBar.style.width = `${percent}%`;
  progressPercent.textContent = `${percent}%`;

  if (data.status === 'running') {
    monitorStatusSubtitle.textContent = `Status: Sedang Mengirim (${data.currentIndex + 1}/${data.stats.total})`;
    broadcastControls.style.display = 'flex';
    btnPause.style.display = 'inline-flex';
    btnResume.style.display = 'none';
    btnStart.disabled = true;
  } else if (data.status === 'paused') {
    monitorStatusSubtitle.textContent = 'Status: Dijeda oleh Pengguna';
    broadcastControls.style.display = 'flex';
    btnPause.style.display = 'none';
    btnResume.style.display = 'inline-flex';
    btnStart.disabled = true;
  } else if (data.status === 'completed') {
    monitorStatusSubtitle.textContent = 'Status: Selesai';
    broadcastControls.style.display = 'none';
    btnStart.disabled = false;
    document.getElementById('countdownCard').style.display = 'none';
    fetchCampaignHistory();
  } else if (data.status === 'stopped') {
    monitorStatusSubtitle.textContent = 'Status: Dihentikan';
    broadcastControls.style.display = 'none';
    btnStart.disabled = false;
    document.getElementById('countdownCard').style.display = 'none';
    fetchCampaignHistory();
  } else {
    monitorStatusSubtitle.textContent = 'Status: Siap / Standby';
    broadcastControls.style.display = 'none';
    btnStart.disabled = false;
    document.getElementById('countdownCard').style.display = 'none';
  }
};

window.appendActivityLog = function (log) {
  const feed = document.getElementById('activityFeed');
  const empty = document.getElementById('feedEmpty');
  if (empty) empty.style.display = 'none';

  const item = document.createElement('div');
  item.className = 'feed-item';

  const badgeClass = log.status === 'success' ? 'success' : log.status === 'failed' ? 'failed' : log.type === 'system' ? 'info' : 'warning';
  const badgeLabel = log.status === 'success' ? 'TERKIRIM' : log.status === 'failed' ? 'GAGAL' : 'INFO';

  item.innerHTML = `
    <span class="feed-time">${log.timestamp || ''}</span>
    <span class="feed-badge ${badgeClass}">${badgeLabel}</span>
    <span class="feed-text">
      ${log.phone ? `<strong>${escapeHtml(log.phone)}</strong> (${escapeHtml(log.name || '')}): ` : ''}
      ${escapeHtml(log.message || '')}
    </span>
  `;

  feed.insertBefore(item, feed.firstChild);
};

window.updateDelayCountdown = function (countdown) {
  const card = document.getElementById('countdownCard');
  const timer = document.getElementById('countdownTimer');
  const message = document.getElementById('countdownMessage');

  if (countdown.secondsLeft > 0) {
    card.style.display = 'flex';
    message.textContent = countdown.message || 'Jeda proteksi anti-banned...';
    timer.textContent = `${countdown.secondsLeft} detik tersisa sebelum pesan berikutnya`;
  } else {
    card.style.display = 'none';
  }
};

function clearLiveLogs() {
  const feed = document.getElementById('activityFeed');
  feed.innerHTML = `
    <div class="feed-empty" id="feedEmpty">
      <i data-lucide="clock"></i>
      <p>Log pengiriman pesan akan muncul di sini secara langsung saat broadcast berjalan.</p>
    </div>
  `;
  lucide.createIcons();
}

// ==========================================================================
// TEMPLATES MANAGEMENT
// ==========================================================================
async function fetchTemplates() {
  try {
    const res = await fetch('/api/templates');
    const result = await res.json();
    if (result.success) {
      state.templates = result.data;
      renderTemplates();
    }
  } catch (error) {
    console.error('Error fetching templates:', error);
  }
}

function renderTemplates() {
  const grid = document.getElementById('templatesGrid');
  if (state.templates.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 48px; color: var(--text-muted);">
        <i data-lucide="layout-template" style="width: 48px; height: 48px; margin-bottom: 12px; color: var(--border-subtle);"></i>
        <p>Belum ada template tersimpan. Buat template baru untuk mempercepat pengiriman pesan rutin.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  grid.innerHTML = state.templates
    .map(
      (t) => `
    <div class="template-card">
      <div>
        <div class="template-card-header">
          <h4>${escapeHtml(t.title)}</h4>
          <button type="button" class="btn-danger btn-sm" onclick="deleteTemplate('${t.id}')">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
        <div class="template-body">${escapeHtml(t.message)}</div>
      </div>
      <div class="template-footer">
        <button type="button" class="btn-secondary btn-sm" onclick="editTemplate('${t.id}')">
          <i data-lucide="edit"></i> Edit
        </button>
        <button type="button" class="btn-primary btn-sm" onclick="useTemplate('${t.id}')">
          <i data-lucide="check"></i> Gunakan
        </button>
      </div>
    </div>
  `
    )
    .join('');

  lucide.createIcons();
}

function openCreateTemplateModal() {
  document.getElementById('templateId').value = '';
  document.getElementById('templateTitle').value = '';
  document.getElementById('templateMessage').value = '';
  document.getElementById('templateModalTitle').textContent = 'Tambah Template Pesan Baru';
  document.getElementById('templateModal').classList.add('active');
}

function closeTemplateModal() {
  document.getElementById('templateModal').classList.remove('active');
}

function saveAsTemplateFromComposer() {
  const msg = document.getElementById('messageContent').value.trim();
  if (!msg) {
    showToast('Tulis pesan terlebih dahulu untuk disimpan sebagai template.', 'error');
    return;
  }
  document.getElementById('templateId').value = '';
  document.getElementById('templateTitle').value = document.getElementById('campaignName').value.trim() || 'Template Baru';
  document.getElementById('templateMessage').value = msg;
  document.getElementById('templateModalTitle').textContent = 'Simpan Pesan Jadi Template';
  document.getElementById('templateModal').classList.add('active');
}

async function saveTemplate() {
  const id = document.getElementById('templateId').value;
  const title = document.getElementById('templateTitle').value.trim();
  const message = document.getElementById('templateMessage').value.trim();

  try {
    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, title, message })
    });

    const result = await res.json();
    if (result.success) {
      showToast(result.message, 'success');
      closeTemplateModal();
      fetchTemplates();
    }
  } catch (error) {
    showToast('Gagal menyimpan template: ' + error.message, 'error');
  }
}

function editTemplate(id) {
  const tpl = state.templates.find((t) => t.id === id);
  if (!tpl) return;
  document.getElementById('templateId').value = tpl.id;
  document.getElementById('templateTitle').value = tpl.title;
  document.getElementById('templateMessage').value = tpl.message;
  document.getElementById('templateModalTitle').textContent = 'Edit Template Pesan';
  document.getElementById('templateModal').classList.add('active');
}

async function deleteTemplate(id) {
  if (!confirm('Hapus template ini?')) return;
  try {
    const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.success) {
      showToast(result.message, 'info');
      fetchTemplates();
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function useTemplate(id) {
  const tpl = state.templates.find((t) => t.id === id);
  if (!tpl) return;
  document.getElementById('messageContent').value = tpl.message;
  document.getElementById('charCounter').textContent = `${tpl.message.length} karakter`;
  updateLivePreview();
  switchTab('broadcast');
  showToast(`Template "${tpl.title}" diterapkan ke penyusun pesan.`, 'success');
}

function openTemplateSelectorModal() {
  if (state.templates.length === 0) {
    showToast('Belum ada template. Silakan buat template terlebih dahulu.', 'info');
    switchTab('templates');
    return;
  }

  const list = document.getElementById('selectTemplateList');
  list.innerHTML = state.templates
    .map(
      (t) => `
    <div class="template-select-item" onclick="selectTemplateAndClose('${t.id}')">
      <strong>${escapeHtml(t.title)}</strong>
      <p>${escapeHtml(t.message)}</p>
    </div>
  `
    )
    .join('');

  document.getElementById('selectTemplateModal').classList.add('active');
}

function closeSelectTemplateModal() {
  document.getElementById('selectTemplateModal').classList.remove('active');
}

function selectTemplateAndClose(id) {
  useTemplate(id);
  closeSelectTemplateModal();
}

// ==========================================================================
// CAMPAIGN HISTORY & REPORT
// ==========================================================================
async function fetchCampaignHistory() {
  try {
    const res = await fetch('/api/broadcast/history');
    const result = await res.json();
    if (result.success) {
      renderCampaignHistory(result.data);
    }
  } catch (err) {
    console.error('Error fetching history:', err);
  }
}

function renderCampaignHistory(campaigns) {
  const tbody = document.getElementById('historyTableBody');
  if (!campaigns || campaigns.length === 0) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="8" class="text-center">Belum ada riwayat broadcast.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = campaigns
    .map(
      (c) => `
    <tr>
      <td>${new Date(c.startedAt).toLocaleString('id-ID')}</td>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td>${c.total}</td>
      <td><span style="color:var(--wa-green);font-weight:700;">${c.sent}</span></td>
      <td><span style="color:var(--rose-500);font-weight:700;">${c.failed}</span></td>
      <td>
        <span class="badge ${c.status === 'completed' ? 'badge-success' : 'badge-warning'}">
          ${c.status === 'completed' ? 'Selesai' : 'Dihentikan'}
        </span>
      </td>
      <td>${c.hasMedia ? `<span class="badge badge-success"><i data-lucide="paperclip"></i> ${escapeHtml(c.mediaName || 'Media')}</span>` : '<span style="color:var(--text-muted);">-</span>'}</td>
      <td>
        <button type="button" class="btn-ghost btn-sm" onclick="exportCampaignLogsToCsv('${c.id}')" title="Download Laporan CSV">
          <i data-lucide="download"></i>
        </button>
        <button type="button" class="btn-danger btn-sm" onclick="deleteCampaignRecord('${c.id}')" title="Hapus Riwayat">
          <i data-lucide="trash-2"></i>
        </button>
      </td>
    </tr>
  `
    )
    .join('');

  lucide.createIcons();
}

async function exportCampaignLogsToCsv(campaignId) {
  try {
    const res = await fetch(`/api/broadcast/history/${campaignId}`);
    const result = await res.json();
    if (!result.success || !result.data) {
      showToast('Gagal memuat log kampanye.', 'error');
      return;
    }

    const campaign = result.data;
    let csv = 'Timestamp,Nomor,Nama,Status,Pesan\n';

    (campaign.logs || []).forEach((log) => {
      const ts = `"${log.timestamp || ''}"`;
      const phone = `"${log.phone || ''}"`;
      const name = `"${(log.name || '').replace(/"/g, '""')}"`;
      const status = `"${log.status || ''}"`;
      const msg = `"${(log.message || '').replace(/"/g, '""')}"`;
      csv += `${ts},${phone},${name},${status},${msg}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `laporan_broadcast_${campaign.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Laporan CSV berhasil diunduh.', 'success');
  } catch (error) {
    showToast('Error exporting CSV: ' + error.message, 'error');
  }
}

async function deleteCampaignRecord(id) {
  if (!confirm('Hapus riwayat ini?')) return;
  try {
    await fetch(`/api/broadcast/history/${id}`, { method: 'DELETE' });
    fetchCampaignHistory();
    showToast('Riwayat berhasil dihapus.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function clearCampaignHistory() {
  if (!confirm('Apakah Anda yakin ingin menghapus SEMUA riwayat broadcast?')) return;
  try {
    await fetch('/api/broadcast/history', { method: 'DELETE' });
    fetchCampaignHistory();
    showToast('Semua riwayat dibersihkan.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==========================================================================
// ANTI-BOT SETTINGS
// ==========================================================================
async function fetchSettings() {
  try {
    const res = await fetch('/api/settings');
    const result = await res.json();
    if (result.success) {
      state.settings = result.data;
      document.getElementById('settingMinDelay').value = result.data.minDelay || 5;
      document.getElementById('settingMaxDelay').value = result.data.maxDelay || 12;
      document.getElementById('settingTypingDuration').value = result.data.typingDuration || 3;
      document.getElementById('settingEnableBatchRest').checked = !!result.data.enableBatchRest;
      document.getElementById('settingBatchSize').value = result.data.batchSize || 20;
      document.getElementById('settingBatchRestDuration').value = result.data.batchRestDuration || 45;

      document.getElementById('topbarDelaySummary').textContent = `Jeda: ${result.data.minDelay} - ${result.data.maxDelay} dtk`;
    }
  } catch (err) {
    console.error('Error fetching settings:', err);
  }
}

async function saveAntiBotSettings() {
  const minDelay = Number(document.getElementById('settingMinDelay').value) || 5;
  const maxDelay = Number(document.getElementById('settingMaxDelay').value) || 12;
  const typingDuration = Number(document.getElementById('settingTypingDuration').value) || 3;
  const enableBatchRest = document.getElementById('settingEnableBatchRest').checked;
  const batchSize = Number(document.getElementById('settingBatchSize').value) || 20;
  const batchRestDuration = Number(document.getElementById('settingBatchRestDuration').value) || 45;

  if (minDelay > maxDelay) {
    showToast('Jeda minimal tidak boleh lebih besar dari jeda maksimal!', 'error');
    return;
  }

  const payload = {
    minDelay,
    maxDelay,
    typingDuration,
    enableBatchRest,
    batchSize,
    batchRestDuration
  };

  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await res.json();
    if (result.success) {
      state.settings = result.data;
      document.getElementById('topbarDelaySummary').textContent = `Jeda: ${result.data.minDelay} - ${result.data.maxDelay} dtk`;
      showToast('Pengaturan anti-banned berhasil disimpan!', 'success');
    }
  } catch (err) {
    showToast('Gagal menyimpan pengaturan: ' + err.message, 'error');
  }
}

// ==========================================================================
// UTILITY HELPERS
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info';
  toast.innerHTML = `<i data-lucide="${icon}"></i> <span>${escapeHtml(message)}</span>`;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function escapeHtml(string) {
  if (!string) return '';
  return String(string)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
