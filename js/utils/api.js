// Utility: Data Loading & Workflow Dispatch
export async function loadData(path) {
  const res = await fetch(path + '?t=' + Date.now());
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

export function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}
window.showToast = showToast;

export async function dispatchWorkflow(workflowFile, inputs) {
  const settings = JSON.parse(localStorage.getItem('aegis-settings') || '{}');
  const repo = settings.repo;
  const pat = settings.pat;
  if (!repo || !pat) throw new Error('設定画面でリポジトリとPATを入力してください');

  const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${workflowFile}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `token ${pat}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ref: 'main', inputs }),
  });
  if (!res.ok && res.status !== 204) {
    const err = await res.text();
    throw new Error(`GitHub API ${res.status}: ${err}`);
  }
}
