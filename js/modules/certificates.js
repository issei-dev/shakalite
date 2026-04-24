// Certificates Module
export function initCertificates(certs) {
  const issued = (certs.certificates || []).filter(c => c.orderStatus === 4 || c.status === 'Issue completed');
  const tbody = document.getElementById('issued-table-body');
  if (issued.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">発行済み証明書はありません</td></tr>';
    return;
  }
  tbody.innerHTML = issued.map(c => `<tr>
    <td>${c.orderId || '—'}</td>
    <td>${c.commonName || '—'}</td>
    <td>${(c.startDate || '').split('T')[0]}</td>
    <td>${(c.expiresAt || c.endDate || '').split('T')[0]}</td>
    <td style="font-size:0.7rem">${c.serialNumber || '—'}</td>
    <td>
      ${c.x509Cert ? `<button class="btn btn-sm btn-secondary" onclick="window.downloadCert('${c.orderId}','x509')">X509</button>` : ''}
      ${c.pkcs7Cert ? `<button class="btn btn-sm btn-secondary" onclick="window.downloadCert('${c.orderId}','pkcs7')">PKCS7</button>` : ''}
    </td>
  </tr>`).join('');
}

window.downloadCert = (orderId, type) => {
  const certs = window.aegisData?.certs?.certificates || [];
  const cert = certs.find(c => c.orderId === orderId);
  if (!cert) return;
  const content = type === 'x509' ? cert.x509Cert : cert.pkcs7Cert;
  if (!content) return;
  const blob = new Blob([content], { type: 'application/x-pem-file' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${orderId}_${type}.pem`;
  a.click();
};
