# ⛊ Aegis — Certificate Management Panel

GlobalSign SOAP API (v4.13) を利用した **DomainSSL 証明書管理パネル**です。  
GitHub Pages でフロントエンド、GitHub Actions でバックエンド（API呼び出し）を処理します。

## 🏗 アーキテクチャ

```
┌─────────────────────┐     ┌──────────────────────┐
│  GitHub Pages        │     │  GitHub Actions       │
│  (静的サイト)         │────▶│  (SOAP API 実行)      │
│  index.html          │     │  Python scripts       │
│  JS / CSS / JSON     │◀────│  → data/*.json 更新   │
└─────────────────────┘     └──────────────────────┘
                                      │
                                      ▼
                            ┌──────────────────────┐
                            │  GlobalSign SOAP API  │
                            │  (SSL/Query/Account)  │
                            └──────────────────────┘
```

## 📁 ファイル構成

```
aegis-panel/
├── index.html                     # メインSPA
├── css/style.css                  # 古風×シャープ デザイン
├── js/
│   ├── app.js                     # メインコントローラ
│   ├── modules/
│   │   ├── dashboard.js           # ダッシュボード
│   │   ├── request.js             # 新規リクエスト
│   │   ├── verify.js              # DNS TXT 認証
│   │   ├── certificates.js        # 発行済み証明書
│   │   ├── autorenew.js           # 自動更新設定
│   │   └── settings.js            # 設定
│   └── utils/api.js               # API ユーティリティ
├── data/
│   ├── certificates.json          # 証明書データ
│   ├── config.json                # 設定（予算・自動更新）
│   ├── pending.json               # 認証待ち注文
│   └── logs.json                  # 実行ログ
├── scripts/
│   ├── gs_api.py                  # GlobalSign SOAP APIヘルパー
│   ├── order_certificate.py       # DVDNSOrder 実行
│   ├── verify_certificate.py      # DNS認証 & 証明書取得
│   └── auto_renew.py              # 自動更新チェック
└── .github/workflows/
    ├── order-cert.yml             # 注文ワークフロー
    ├── verify-cert.yml            # 認証ワークフロー
    ├── auto-renew.yml             # 自動更新（cron）
    └── decode-csr.yml             # CSRデコード
```

## 🚀 セットアップ手順

### 1. GitHub リポジトリ作成

```bash
git clone https://github.com/YOUR_USER/aegis-panel.git
cd aegis-panel
```

### 2. GitHub Secrets を設定

リポジトリの Settings → Secrets and variables → Actions に以下を追加:

| Secret 名 | 値 |
|---|---|
| `GS_ENV` | `test` または `prod` |
| `GS_USERNAME` | GlobalSign API ユーザー名 |
| `GS_PASSWORD` | GlobalSign API パスワード |

### 3. GitHub Pages を有効化

Settings → Pages → Source: `Deploy from a branch` → Branch: `main` → `/` (root)

### 4. GitHub PAT を発行

Settings → Developer settings → Personal access tokens → Generate new token  
スコープ: `repo`, `workflow`

### 5. パネルの設定画面で入力

- **リポジトリ**: `YOUR_USER/aegis-panel`
- **PAT**: 上で発行したトークン

## 📋 使い方

### 新規証明書リクエスト
1. 「新規リクエスト」タブで CSR を貼り付け
2. 担当者情報を入力して送信
3. GitHub Actions が DVDNSOrder を実行
4. 「認証実行」タブに DNS TXT 値が表示される
5. DNS に TXT レコードを手動設定
6. 「認証実行」ボタンをクリック → 証明書発行

### 自動更新
1. 「自動更新」タブで更新日数・予算を設定
2. 毎日 cron で期限切れ間近の証明書をチェック
3. 予算上限に達した場合は自動停止＆UI警告
4. 手動で予算リセット可能

## ⚠ 注意事項

- **API 認証情報**はブラウザに保存されません（GitHub Secrets のみ）
- **DNS TXT レコードの設定は手動**です（完全自動化には DNS API 連携が別途必要）
- 証明書の最大有効期間は **199日（6ヶ月）** です（CA/B Forum準拠）
- DVC（Domain Validation Code）は **30日間有効** です
