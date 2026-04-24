// Dashboard Module
export function initDashboard(certs, config) {
  refreshDashboard(certs, config);
}

export function refreshDashboard(certs, config) {
  const list = certs.certificates || [];
  const now = new Date();
  const daysBefore = config?.autoRenew?.daysBefore || 30;

  const active = list.filter(c => c.status === 'Issue completed' || c.orderStatus === 4);
  const expiring = active.filter(c => {
    const end = new Date(c.expiresAt || c.endDate);
    const diff = Math.ceil((end - now) / 86400000);
    return diff > 0 && diff <= daysBefore;
  });

  document.getElementById('kpi-total').textContent = list.length;
  document.getElementById('kpi-active').textContent = active.length;
  document.getElementById('kpi-expiring').textContent = expiring.length;

  const ar = config?.autoRenew || {};
  const remaining = (ar.budgetLimit || 0) - (ar.budgetUsed || 0);
  document.getElementById('kpi-budget').textContent = remaining.toLocaleString() + ' ' + (ar.currency || 'JPY');

  // Header badges
  const badge = document.getElementById('budget-badge');
  badge.textContent = `予算残: ${remaining.toLocaleString()}`;
  badge.className = remaining > 0 ? 'badge badge-ok' : 'badge badge-danger';

  const alertBadge = document.getElementById('alert-badge');
  if (expiring.length > 0) {
    alertBadge.textContent = `⚠ ${expiring.length}`;
    alertBadge.className = 'badge badge-warn';
  } else {
    alertBadge.className = 'badge badge-hidden';
  }

  // Table
  const tbody = document.getElementById('cert-table-body');
  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">証明書データがありません</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(c => {
    const end = new Date(c.expiresAt || c.endDate || '');
    const diff = Math.ceil((end - now) / 86400000);
    const statusClass = diff <= 0 ? 'status-expired' : (c.orderStatus === 4 || c.status === 'Issue completed') ? 'status-active' : 'status-pending';
    const statusLabel = c.status || getStatusLabel(c.orderStatus);
    const daysClass = diff <= 7 ? 'days-danger' : diff <= 30 ? 'days-warn' : '';
    return `<tr>
      <td>${c.orderId || '—'}</td>
      <td>${c.commonName || c.fqdn || '—'}</td>
      <td>${c.productCode || 'DV'}</td>
      <td class="${statusClass}">${statusLabel}</td>
      <td>${end.toISOString().split('T')[0]}</td>
      <td class="${daysClass}">${diff > 0 ? diff + '日' : '期限切れ'}</td>
    </tr>`;
  }).join('');
}

function getStatusLabel(code) {
  const map = { 1:'INITIAL', 2:'審査中', 3:'キャンセル', 4:'発行完了', 5:'キャンセル(発行済)', 6:'失効待ち', 7:'失効済' };
  return map[code] || '不明';
}
