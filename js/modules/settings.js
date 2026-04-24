// Settings Module
import { showToast } from '../utils/api.js';

export function initSettings(config) {
  // Load from localStorage
  const saved = JSON.parse(localStorage.getItem('aegis-settings') || '{}');
  document.getElementById('set-env').value = saved.env || config.env || 'test';
  document.getElementById('set-repo').value = saved.repo || config.repo || '';
  document.getElementById('set-pat').value = saved.pat || '';

  document.getElementById('btn-save-settings').addEventListener('click', () => {
    const settings = {
      env: document.getElementById('set-env').value,
      repo: document.getElementById('set-repo').value,
      pat: document.getElementById('set-pat').value,
    };
    localStorage.setItem('aegis-settings', JSON.stringify(settings));
    showToast('設定を保存しました', 'success');
  });

  document.getElementById('btn-test-connection').addEventListener('click', async () => {
    const repo = document.getElementById('set-repo').value;
    const pat = document.getElementById('set-pat').value;
    if (!repo || !pat) { showToast('リポジトリとPATを入力してください', 'error'); return; }
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows`, {
        headers: { Authorization: `token ${pat}`, Accept: 'application/vnd.github.v3+json' }
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`接続成功 — ${data.total_count} ワークフロー検出`, 'success');
      } else {
        showToast(`接続失敗: ${res.status} ${res.statusText}`, 'error');
      }
    } catch (err) {
      showToast('接続エラー: ' + err.message, 'error');
    }
  });
}
