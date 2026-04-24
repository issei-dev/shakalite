// ========================================
// Aegis — Main Application Controller
// ========================================
import { initDashboard, refreshDashboard } from './modules/dashboard.js';
import { initRequest } from './modules/request.js';
import { initVerify } from './modules/verify.js';
import { initCertificates } from './modules/certificates.js';
import { initAutoRenew } from './modules/autorenew.js';
import { initSettings } from './modules/settings.js';
import { loadData, showToast } from './utils/api.js';

// ----- Tab Navigation -----
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const tab = link.dataset.tab;
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    link.classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
  });
});

// ----- Modal -----
window.openModal = (title, bodyHTML) => {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHTML;
  document.getElementById('modal-overlay').classList.remove('hidden');
};
window.closeModal = () => {
  document.getElementById('modal-overlay').classList.add('hidden');
};
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

// ----- Init -----
async function init() {
  try {
    const [certs, config, pending, logs] = await Promise.all([
      loadData('data/certificates.json'),
      loadData('data/config.json'),
      loadData('data/pending.json'),
      loadData('data/logs.json'),
    ]);
    window.aegisData = { certs, config, pending, logs };

    initDashboard(certs, config);
    initRequest(config);
    initVerify(pending);
    initCertificates(certs);
    initAutoRenew(config, logs);
    initSettings(config);

    showToast('データを読み込みました', 'success');
  } catch (err) {
    console.warn('Initial load:', err.message);
    window.aegisData = {
      certs: { certificates: [] },
      config: { autoRenew: { enabled: true, daysBefore: 30, budgetLimit: 100000, budgetUsed: 0, currency: 'JPY' }, env: 'test', repo: '', pat: '' },
      pending: { orders: [] },
      logs: { entries: [] }
    };
    initDashboard(window.aegisData.certs, window.aegisData.config);
    initRequest(window.aegisData.config);
    initVerify(window.aegisData.pending);
    initCertificates(window.aegisData.certs);
    initAutoRenew(window.aegisData.config, window.aegisData.logs);
    initSettings(window.aegisData.config);
    showToast('初期データなし — サンプルモードで起動', 'info');
  }
}
init();
