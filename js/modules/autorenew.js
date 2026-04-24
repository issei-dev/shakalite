// Auto-Renew Module
import { showToast } from '../utils/api.js';

export function initAutoRenew(config, logs) {
  const ar = config?.autoRenew || {};

  // Populate form
  const daysSelect = document.getElementById('ar-days');
  if (ar.daysBefore) daysSelect.value = ar.daysBefore;
  document.getElementById('ar-budget').value = ar.budgetLimit || 100000;
  document.getElementById('ar-currency').value = ar.currency || 'JPY';
  document.getElementById('ar-enabled').checked = ar.enabled !== false;

  // Budget bar
  updateBudgetBar(ar);

  // Budget warning
  if (ar.budgetUsed >= ar.budgetLimit && ar.budgetLimit > 0) {
    document.getElementById('budget-warning').classList.remove('hidden');
  }

  // Save
  document.getElementById('btn-save-ar').addEventListener('click', () => {
    const newConfig = {
      ...config,
      autoRenew: {
        ...ar,
        enabled: document.getElementById('ar-enabled').checked,
        daysBefore: parseInt(daysSelect.value),
        budgetLimit: parseInt(document.getElementById('ar-budget').value),
        currency: document.getElementById('ar-currency').value,
      }
    };
    localStorage.setItem('aegis-config', JSON.stringify(newConfig));
    window.aegisData.config = newConfig;
    updateBudgetBar(newConfig.autoRenew);
    showToast('自動更新設定を保存しました', 'success');
  });

  // Reset budget
  document.getElementById('btn-reset-budget').addEventListener('click', () => {
    if (!confirm('予算カウンタをリセットしますか？')) return;
    const updated = { ...config, autoRenew: { ...config.autoRenew, budgetUsed: 0 } };
    localStorage.setItem('aegis-config', JSON.stringify(updated));
    window.aegisData.config = updated;
    updateBudgetBar(updated.autoRenew);
    document.getElementById('budget-warning').classList.add('hidden');
    showToast('予算カウンタをリセットしました', 'success');
  });

  // Logs
  const entries = logs?.entries || [];
  const tbody = document.getElementById('log-table-body');
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">ログはありません</td></tr>';
  } else {
    tbody.innerHTML = entries.map(e => `<tr>
      <td>${e.timestamp || '—'}</td>
      <td>${e.orderId || '—'}</td>
      <td>${e.fqdn || '—'}</td>
      <td>${e.action || '—'}</td>
      <td class="${e.result === 'success' ? 'status-active' : 'status-expired'}">${e.result || '—'}</td>
      <td>${e.price || '—'}</td>
    </tr>`).join('');
  }
}

function updateBudgetBar(ar) {
  const used = ar.budgetUsed || 0;
  const limit = ar.budgetLimit || 1;
  const pct = Math.min(100, (used / limit) * 100);
  document.getElementById('budget-bar-fill').style.width = pct + '%';
  document.getElementById('budget-used').textContent = used.toLocaleString();
  document.getElementById('budget-limit').textContent = limit.toLocaleString();
}
