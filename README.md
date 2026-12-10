# PROJECT GRIM — NOX LUME STUDIO

ワンボタン・トラップアクション **PROJECT GRIM** の公式リポジトリ（GitHub Pages 公開・PWA 対応版）。

---

## 1. PWA 実装仕様

### 関連ファイル
- `manifest.webmanifest` — Web App Manifest（相対パス構成・GitHub Pages サブパス公開対応）
  - 識別 ID: `./?app=nox-lume-project-grim`
  - スコープ: `./` / 起動 URL: `./?source=pwa`
  - 表示モード: `display: "standalone"` / `display_override: ["fullscreen", "standalone"]` / `orientation: "landscape"`
- `public/icons/` — PWA 公式 PNG アイコン
  - `icon-192.png` (192×192, `any`)
  - `icon-512.png` (512×512, `any`)
  - `icon-maskable-512.png` (512×512, `maskable`・周囲14%以上のセーフゾーン確保)
  - `apple-touch-icon.png` (180×180, iOS Safari ホーム画面用 PNG)
- `sw.js` — ゲーム専用 Service Worker（キャッシュ接頭辞 `nox-lume-project-grim-` で他ゲームと完全分離）
- `pwa-manifest.json` — 自動生成されるビルドハッシュ／バージョン情報
- `pwa.js` — Service Worker 登録、インストール UI（Chromium `beforeinstallprompt` + iOS Safari 案内モーダル）、安全タイミングの自動更新通知、オフライン表示、スマホ PWA 画面制御
- `scripts/sync-pwa.mjs` — コアファイルと `assets.js` 参照画像の SHA-256 ハッシュを自動計算し、`sw.js` と `pwa-manifest.json` を同期するスクリプト

### キャッシュ戦略と他ゲームとの非干渉
- **スコープ**: `navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })` により本ゲームのディレクトリ配下のみを制御します。
- **キャッシュ分離**: すべてのキャッシュ名に `nox-lume-project-grim-` を付与し、`activate` 時はこの接頭辞を持つ旧バージョンのキャッシュのみを削除します。同じ GitHub Pages ドメイン上の他ゲームのキャッシュや Service Worker には干渉しません。
- **2層キャッシュ**:
  1. `nox-lume-project-grim-core-<coreVersion>`: HTML / CSS / JS / Manifest / アイコンをバージョン単位で一括キャッシュ（HTML と JS のバージョン不一致を防止）。
  2. `nox-lume-project-grim-assets-<assetsVersion>`: `assets.js` で参照される画像素材をオンデマンド＋アイドル時バックグラウンドでキャッシュ。空き容量不足（`QuotaExceededError`）時もエラーで停止しません。

### 自動アップデートとプレイ中断防止
1. 起動時・バックグラウンド復帰時・オンライン復帰時・30分おきに `sw.js` の更新を自動確認します。
2. 新版を検知するとバックグラウンドで新 `CORE_CACHE` を完全に事前取得します。途中で失敗した場合は旧 Service Worker がそのまま維持され、従来どおりプレイできます。
3. 取得完了後、**プレイ中・一時停止中（`play` / `paused`）には更新通知や強制リロードを行いません**。タイトル画面・クリア画面・失敗画面・エンディング画面など安全な画面に遷移したタイミングで「最新バージョンが利用可能です（今すぐ更新 / あとで）」を表示します。
4. 「今すぐ更新」または次回コールド起動時に新 Service Worker へ切り替わり、旧キャッシュは自動削除されます。

### PWA 起動時の画面制御とフルスクリーン連携
- **PC 版・通常ブラウザ版**: タイトル画面右上とヘッダーの `FULLSCREEN` / `EXIT FULLSCREEN` ボタンを維持します。
- **スマホ PWA 版（`standalone` / `fullscreen` + スマートフォン判定）**:
  - 既存のフルスクリーン切替ボタンを自動非表示にし、空きスペースを残しません。
  - 対応端末では `screen.orientation.lock('landscape')` により横画面固定を試みます（非対応端末のエラーは無害に吸収）。
  - 横画面固定できない端末（iPhone など）で縦持ちされた場合は「端末を横向きにしてください」を表示します。
- **インストールボタン**: すでに PWA として起動している場合やインストール完了後は自動で非表示になります。

### セーブデータの保護と環境制約
- セーブデータは `progress.js` により `localStorage` の固定キー（`nox-lume.project-grim.progress.v2` / `v1`、`nox-lume.project-grim.settings.v1`）へ保存されており、PWA アップデートやキャッシュ削除の影響を受けません。
- **端末・OS による制約**:
  - **Android Chrome / PC Chrome・Edge**: 同一オリジンのブラウザ版とインストール版 PWA で `localStorage`（セーブデータ）が共有されます。
  - **iPhone / iPad（iOS Safari）**: OS 仕様により、通常 Safari ブラウザとホーム画面に追加した PWA の `localStorage` は分離されており、双方のセーブデータは自動共有されません。

---

## 2. 今後の継続開発・更新手順（開発者・AI 向け）

プログラム、ステージ、ストーリー、画像、音楽、効果音などを追加・変更した後は、GitHub Pages へ公開する前に **必ず以下のコマンドを実行** してください。

```bash
npm run pwa:sync
npm run lint
```

（`npm run build` にも `npm run pwa:sync` が組み込まれています。）

### `npm run pwa:sync` が自動で行うこと
- `package.json` のバージョンおよび全コアファイルの SHA-256 ハッシュから `coreVersion` を自動生成
- `assets.js` に登録されている全画像パスを自動検出し、`assetsVersion` とオフラインキャッシュ対象リストを更新
- `sw.js` と `pwa-manifest.json` を自動書き換え（`sw.js` のバイト内容が変化することで、既インストール済み PWA にも自動で更新が配信されます）

### 継続開発時の注意事項（AI・開発者共通）
1. 新しい JS モジュールをルートに追加した場合は、`scripts/sync-pwa.mjs` の `CORE_FILES` 配列へ追加してから `npm run pwa:sync` を実行してください。
2. 新しい画像素材を追加する場合は、従来どおり `assets.js` に相対パス（`./public/assets/...`）で登録し、`npm run pwa:sync` を実行すれば自動でキャッシュ対象へ反映されます。
3. GitHub Pages のサブパス公開を壊さないよう、`manifest.webmanifest`・`index.html`・`sw.js`・`assets.js` では先頭 `/` のルート絶対パスを使わず、必ず `./` の相対パスを維持してください。
4. `progress.js` の `localStorage` キー名や後方互換読み込みは変更しないでください。
5. `sw.js` の `CACHE_PREFIX`（`nox-lume-project-grim-`）を変更・削除しないでください。
