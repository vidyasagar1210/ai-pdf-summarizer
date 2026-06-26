/* =========================================================
   AI PDF Summarizer — script.js
   Modules: Theme | Upload | API | Markdown | History | Toast
   ========================================================= */

const API_BASE = '/api';
const MAX_HISTORY = 5;

// ── DOM refs ──────────────────────────────────────────────
const themeToggle     = document.getElementById('themeToggle');
const uploadZone      = document.getElementById('uploadZone');
const fileInput       = document.getElementById('fileInput');
const browseBtn       = document.getElementById('browseBtn');
const filePreview     = document.getElementById('filePreview');
const fileName        = document.getElementById('fileName');
const fileSize        = document.getElementById('fileSize');
const removeFile      = document.getElementById('removeFile');
const generateBtn     = document.getElementById('generateBtn');
const clearBtn        = document.getElementById('clearBtn');
const loaderOverlay   = document.getElementById('loaderOverlay');
const outputSection   = document.getElementById('outputSection');
const summaryBody     = document.getElementById('summaryBody');
const summaryTypeBadge= document.getElementById('summaryTypeBadge');
const copyBtn         = document.getElementById('copyBtn');
const downloadBtn     = document.getElementById('downloadBtn');
const processingTime  = document.getElementById('processingTime');
const statPages       = document.getElementById('statPages');
const statWords       = document.getElementById('statWords');
const statChars       = document.getElementById('statChars');
const statReading     = document.getElementById('statReading');
const errorBanner     = document.getElementById('errorBanner');
const errorMessage    = document.getElementById('errorMessage');
const historySection  = document.getElementById('historySection');
const historyList     = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const toastContainer  = document.getElementById('toastContainer');
const currentYear     = document.getElementById('currentYear');

// ── State ─────────────────────────────────────────────────
let selectedFile      = null;
let currentSummary    = null;
let currentFilename   = null;
let isProcessing      = false;

// ═══════════════════════════════════════════════════════════
// THEME
// ═══════════════════════════════════════════════════════════
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '🌙' : '☀️';
  localStorage.setItem('pdfSummarizerTheme', theme);
}

function initTheme() {
  const saved = localStorage.getItem('pdfSummarizerTheme') || 'dark';
  applyTheme(saved);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ═══════════════════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ═══════════════════════════════════════════════════════════
function showToast(message, type = 'success') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// ═══════════════════════════════════════════════════════════
// FILE UPLOAD
// ═══════════════════════════════════════════════════════════
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function setFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    showError('Only PDF files are accepted. Please select a .pdf file.');
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    showError('File exceeds the 20 MB limit. Please choose a smaller file.');
    return;
  }
  selectedFile = file;
  fileName.textContent = file.name;
  fileSize.textContent = formatBytes(file.size);
  filePreview.classList.add('visible');
  generateBtn.disabled = false;
  hideError();
}

function clearFile() {
  selectedFile = null;
  fileInput.value = '';
  filePreview.classList.remove('visible');
  generateBtn.disabled = true;
}

// Drag & Drop
uploadZone.addEventListener('dragenter', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragover',  e => { e.preventDefault(); });
uploadZone.addEventListener('dragleave', e => { if (!uploadZone.contains(e.relatedTarget)) uploadZone.classList.remove('drag-over'); });
uploadZone.addEventListener('drop', e => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) setFile(file);
});

// Click to open dialog
browseBtn.addEventListener('click', () => fileInput.click());
uploadZone.addEventListener('click', e => { if (e.target !== browseBtn) fileInput.click(); });
uploadZone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });

fileInput.addEventListener('change', () => { if (fileInput.files[0]) setFile(fileInput.files[0]); });
removeFile.addEventListener('click', e => { e.stopPropagation(); clearFile(); });

// ═══════════════════════════════════════════════════════════
// ERROR BANNER
// ═══════════════════════════════════════════════════════════
function showError(msg) {
  errorMessage.textContent = msg;
  errorBanner.classList.add('visible');
  errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideError() {
  errorBanner.classList.remove('visible');
}

// ═══════════════════════════════════════════════════════════
// MARKDOWN RENDERER (lightweight, no library)
// ═══════════════════════════════════════════════════════════
function renderMarkdown(md) {
  let html = md
    // Headings
    .replace(/^### (.+)$/gm,  '<h3>$1</h3>')
    .replace(/^## (.+)$/gm,   '<h2>$1</h2>')
    .replace(/^# (.+)$/gm,    '<h1>$1</h1>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.+?)\*/g,    '<em>$1</em>')
    // Horizontal rule
    .replace(/^---$/gm,        '<hr />')
    // Unordered list items
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    // Ordered list items
    .replace(/^\d+\. (.+)$/gm,'<li>$1</li>');

  // Wrap consecutive <li> in <ul>
  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, match => `<ul>${match}</ul>`);

  // Paragraphs — wrap lines not starting with a block element
  html = html.split('\n\n').map(block => {
    if (/^<(h[1-6]|ul|ol|li|hr|blockquote)/.test(block.trim())) return block;
    if (!block.trim()) return '';
    return `<p>${block.trim().replace(/\n/g, '<br />')}</p>`;
  }).join('\n');

  return html;
}

// ═══════════════════════════════════════════════════════════
// SUMMARY TYPE LABEL
// ═══════════════════════════════════════════════════════════
const TYPE_LABELS = {
  short:     'Short Summary',
  detailed:  'Detailed',
  bullets:   'Bullet Points',
  highlights:'Key Highlights',
};

function getSelectedType() {
  return document.querySelector('input[name="summaryType"]:checked')?.value || 'short';
}

// ═══════════════════════════════════════════════════════════
// API CALL
// ═══════════════════════════════════════════════════════════
async function generateSummary() {
  if (!selectedFile || isProcessing) return;

  isProcessing = true;
  hideError();
  generateBtn.disabled = true;
  clearBtn.disabled = true;
  outputSection.classList.remove('visible');
  loaderOverlay.classList.add('active');

  const formData = new FormData();
  formData.append('file', selectedFile);
  formData.append('summaryType', getSelectedType());

  try {
    const res = await fetch(`${API_BASE}/summarize`, { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok) {
      showError(data.error || `Server error ${res.status}`);
      return;
    }

    displayResult(data);
    saveToHistory(data);
    showToast('Summary generated successfully!');

  } catch (err) {
    showError('Cannot connect to the server. Make sure the backend is running on port 5000.');
  } finally {
    isProcessing = false;
    generateBtn.disabled = false;
    clearBtn.disabled = false;
    loaderOverlay.classList.remove('active');
  }
}

// ═══════════════════════════════════════════════════════════
// DISPLAY RESULT
// ═══════════════════════════════════════════════════════════
function displayResult(data) {
  currentSummary  = data.summary;
  currentFilename = data.filename;

  statPages.textContent   = data.pages?.toLocaleString()      || '—';
  statWords.textContent   = data.words?.toLocaleString()      || '—';
  statChars.textContent   = data.characters?.toLocaleString() || '—';
  statReading.textContent = data.readingTime                  || '—';

  summaryBody.innerHTML   = renderMarkdown(data.summary || '');
  summaryTypeBadge.textContent = TYPE_LABELS[data.summaryType] || data.summaryType || 'Summary';
  processingTime.textContent   = `Processed in ${data.processingTime || '—'}`;

  outputSection.classList.add('visible');
  outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ═══════════════════════════════════════════════════════════
// COPY & DOWNLOAD
// ═══════════════════════════════════════════════════════════
copyBtn.addEventListener('click', async () => {
  if (!currentSummary) return;
  try {
    await navigator.clipboard.writeText(currentSummary);
    showToast('Summary copied to clipboard!');
    copyBtn.innerHTML = '<span>✅</span> Copied!';
    setTimeout(() => { copyBtn.innerHTML = '<span>📋</span> Copy'; }, 2000);
  } catch {
    showToast('Could not copy. Please select and copy manually.', 'error');
  }
});

downloadBtn.addEventListener('click', () => {
  if (!currentSummary) return;
  const blob = new Blob([currentSummary], { type: 'text/plain;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `summary_${(currentFilename || 'document').replace('.pdf', '')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Summary downloaded!');
});

// ═══════════════════════════════════════════════════════════
// CLEAR
// ═══════════════════════════════════════════════════════════
function clearAll() {
  clearFile();
  hideError();
  outputSection.classList.remove('visible');
  loaderOverlay.classList.remove('active');
  currentSummary  = null;
  currentFilename = null;
  summaryBody.innerHTML = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

clearBtn.addEventListener('click', clearAll);

// ═══════════════════════════════════════════════════════════
// HISTORY (localStorage)
// ═══════════════════════════════════════════════════════════
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('pdfSummarizerHistory') || '[]'); }
  catch { return []; }
}

function saveHistory(items) {
  localStorage.setItem('pdfSummarizerHistory', JSON.stringify(items));
}

function saveToHistory(data) {
  const history = loadHistory();
  const entry = {
    id:          Date.now(),
    filename:    data.filename,
    summaryType: data.summaryType,
    pages:       data.pages,
    words:       data.words,
    summary:     data.summary,
    timestamp:   new Date().toLocaleString(),
  };
  history.unshift(entry);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  saveHistory(history);
  renderHistory();
}

function renderHistory() {
  const history = loadHistory();
  if (history.length === 0) {
    historySection.classList.remove('visible');
    return;
  }
  historySection.classList.add('visible');
  historyList.innerHTML = '';
  history.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.setAttribute('role', 'listitem');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', `Load summary for ${entry.filename}`);
    item.innerHTML = `
      <span aria-hidden="true">📄</span>
      <div class="history-info">
        <div class="history-filename">${escapeHtml(entry.filename)}</div>
        <div class="history-meta">${entry.timestamp} · ${entry.pages} pages · ${(entry.words||0).toLocaleString()} words</div>
      </div>
      <span class="history-badge">${TYPE_LABELS[entry.summaryType] || entry.summaryType}</span>
    `;
    item.addEventListener('click', () => loadFromHistory(entry));
    item.addEventListener('keydown', e => { if (e.key === 'Enter') loadFromHistory(entry); });
    historyList.appendChild(item);
  });
}

function loadFromHistory(entry) {
  currentSummary  = entry.summary;
  currentFilename = entry.filename;
  statPages.textContent   = entry.pages?.toLocaleString()  || '—';
  statWords.textContent   = entry.words?.toLocaleString()  || '—';
  statChars.textContent   = '—';
  statReading.textContent = '—';
  summaryBody.innerHTML   = renderMarkdown(entry.summary || '');
  summaryTypeBadge.textContent = TYPE_LABELS[entry.summaryType] || entry.summaryType;
  processingTime.textContent   = `Loaded from history · ${entry.timestamp}`;
  outputSection.classList.add('visible');
  outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('History item loaded.');
}

clearHistoryBtn.addEventListener('click', () => {
  saveHistory([]);
  renderHistory();
  showToast('History cleared.');
});

// ═══════════════════════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════════════════
document.addEventListener('keydown', e => {
  // Ctrl+Enter — Generate
  if (e.ctrlKey && e.key === 'Enter' && !generateBtn.disabled) {
    e.preventDefault();
    generateSummary();
  }
  // Ctrl+Shift+C — Copy
  if (e.ctrlKey && e.shiftKey && e.key === 'C' && currentSummary) {
    e.preventDefault();
    copyBtn.click();
  }
  // Escape — Clear
  if (e.key === 'Escape' && !isProcessing) {
    clearAll();
  }
});

// ═══════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ═══════════════════════════════════════════════════════════
// GENERATE BUTTON
// ═══════════════════════════════════════════════════════════
generateBtn.addEventListener('click', generateSummary);

// ═══════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════
function init() {
  initTheme();
  renderHistory();
  currentYear.textContent = new Date().getFullYear();
}

init();
