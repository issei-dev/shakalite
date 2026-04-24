// Request Module
import { dispatchWorkflow, showToast } from '../utils/api.js';

export function initRequest(config) {
  document.getElementById('btn-decode-csr').addEventListener('click', handleDecode);
  document.getElementById('request-form').addEventListener('submit', handleOrder);
}

async function handleDecode() {
  const csr = document.getElementById('req-csr').value.trim();
  if (!csr) { showToast('CSRを入力してください', 'error'); return; }

  const result = document.getElementById('decode-result');
  const output = document.getElementById('decode-output');
  result.classList.remove('hidden');
  output.textContent = 'GitHub Actions に DecodeCSR を送信中…';

  try {
    await dispatchWorkflow('decode-csr.yml', { csr: csr });
    output.textContent = 'ワークフローをディスパッチしました。\nActions 完了後に data/decode-result.json が更新されます。\nページをリロードして結果を確認してください。';
    showToast('DecodeCSR ワークフローを起動しました', 'success');
  } catch (err) {
    output.textContent = 'エラー: ' + err.message;
    showToast('ワークフロー起動に失敗しました', 'error');
  }
}

async function handleOrder(e) {
  e.preventDefault();
  const csr = document.getElementById('req-csr').value.trim();
  const product = document.getElementById('req-product').value;
  const orderKind = document.getElementById('req-orderkind').value;
  const months = document.getElementById('req-months').value;
  const firstName = document.getElementById('req-firstname').value.trim();
  const lastName = document.getElementById('req-lastname').value.trim();
  const phone = document.getElementById('req-phone').value.trim();
  const email = document.getElementById('req-email').value.trim();

  if (!csr || !firstName || !lastName || !phone || !email) {
    showToast('必須項目をすべて入力してください', 'error');
    return;
  }

  const resultDiv = document.getElementById('order-result');
  const outputDiv = document.getElementById('order-output');
  resultDiv.classList.remove('hidden');
  outputDiv.innerHTML = '<p>GitHub Actions に DVDNSOrder を送信中…</p>';

  try {
    await dispatchWorkflow('order-cert.yml', {
      csr, product_code: product, order_kind: orderKind,
      months, first_name: firstName, last_name: lastName,
      phone, email
    });
    outputDiv.innerHTML = `
      <div class="alert alert-success">
        ✅ 注文ワークフローをディスパッチしました。<br>
        Actions 完了後、<strong>認証実行</strong>タブに DNS TXT 値が表示されます。
      </div>`;
    showToast('注文ワークフローを起動しました', 'success');
  } catch (err) {
    outputDiv.innerHTML = `<div class="alert alert-danger">エラー: ${err.message}</div>`;
    showToast('ワークフロー起動に失敗しました', 'error');
  }
}
