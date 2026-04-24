// Verify Module
import { dispatchWorkflow, showToast } from '../utils/api.js';

export function initVerify(pending) {
  refreshVerifyTable(pending);
}

function refreshVerifyTable(pending) {
  const orders = pending?.orders || [];
  const tbody = document.getElementById('verify-table-body');
  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-msg">未認証の注文はありません</td></tr>';
    return;
  }
  tbody.innerHTML = orders.map(o => `<tr>
    <td>${o.orderId}</td>
    <td>${o.fqdn || '—'}</td>
    <td>
      <code style="font-size:0.72rem;word-break:break-all;">${o.dnsTxt || '—'}</code>
      <button class="copy-btn" onclick="navigator.clipboard.writeText('${o.dnsTxt || ''}');window.showToast && showToast('コピーしました','info')">Copy</button>
    </td>
    <td>${(o.verificationFqdns || []).join(', ') || '—'}</td>
    <td><button class="btn btn-sm btn-primary" onclick="window.verifyOrder('${o.orderId}','${(o.verificationFqdns||[])[0]||''}')">認証実行</button></td>
  </tr>`).join('');
}

window.verifyOrder = async (orderId, approverFqdn) => {
  if (!confirm(`OrderID: ${orderId} の DNS TXT 認証を実行しますか？\n認証先: ${approverFqdn}`)) return;
  try {
    await dispatchWorkflow('verify-cert.yml', { order_id: orderId, approver_fqdn: approverFqdn });
    showToast('認証ワークフローを起動しました', 'success');
  } catch (err) {
    showToast('エラー: ' + err.message, 'error');
  }
};
