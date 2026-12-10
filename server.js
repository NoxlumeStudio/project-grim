import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RELEASES_DIR = path.resolve(__dirname, 'releases');

const DEFAULT_PORT = Number(process.env.DEFAULT_APP_PORT) || 3000;
const NGINX_PORT = Number(process.env.NGINX_PORT) || 0;
const ENV_PORT = Number(process.env.PORT) || 0;
const PORT = ENV_PORT && ENV_PORT !== NGINX_PORT ? ENV_PORT : DEFAULT_PORT;
const HOST = '0.0.0.0';

const RELEASE_DOWNLOADS = new Map([
  ['project-grim-v10.0-game-jam-edition.zip', {
    file: 'project-grim-v10.0-game-jam-edition.zip',
    label: 'Ver.10.0 ゲームジャム提出用パッケージ（推奨）',
    detail: '実行用HTML/CSS/JS＋参照画像153点のみ（開発ファイル除外・166ファイル）',
  }],
  ['project-grim-v10.0-source-backup.zip', {
    file: 'project-grim-v10.0-source-backup.zip',
    label: 'Ver.10.0 ソース＋全素材バックアップ',
    detail: 'Ver.10.0 の全ソースコードと全素材（173ファイル）',
  }],
  ['project-grim-v9.2-backup.zip', {
    file: 'project-grim-v9.2-backup.zip',
    label: 'Ver.9.2 改修前バックアップ',
    detail: 'Ver.10.0 適用前の復元用フルバックアップ（173ファイル）',
  }],
]);

const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/metadata.json',
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

function isBlocked(pathname) {
  if (BLOCKED_PATHS.has(pathname)) return true;
  if (pathname.startsWith('/node_modules') || pathname.startsWith('/scripts') || pathname.startsWith('/releases')) return true;
  if (pathname.toLowerCase().endsWith('.zip')) return true;
  const segments = pathname.split('/').filter(Boolean);
  return segments.some(seg => seg.startsWith('.') || seg === '..');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function serveDownloadsPage(res, method) {
  const items = [];
  for (const [key, meta] of RELEASE_DOWNLOADS.entries()) {
    const target = path.resolve(RELEASES_DIR, meta.file);
    if (!target.startsWith(RELEASES_DIR + path.sep)) continue;
    let sizeMb = '—';
    try {
      const st = await fs.stat(target);
      sizeMb = `${(st.size / (1024 * 1024)).toFixed(2)} MB`;
    } catch {
      continue;
    }
    items.push(
      `<li>
        <div class="meta">
          <strong>${escapeHtml(meta.label)}</strong>
          <span class="file">${escapeHtml(meta.file)} (${escapeHtml(sizeMb)})</span>
          <span class="desc">${escapeHtml(meta.detail)}</span>
        </div>
        <a class="btn" href="/downloads/${encodeURIComponent(key)}" download="${escapeHtml(meta.file)}">ダウンロード</a>
      </li>`
    );
  }
  const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PROJECT GRIM Ver.10.0 ダウンロード | NOX LUME STUDIO</title>
<style>
  body{margin:0;background:#120d16;color:#f4ead8;font-family:"Hiragino Sans","Yu Gothic UI",sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box}
  main{width:100%;max-width:760px;background:#1c1423;border:1px solid #493855;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,.45)}
  h1{margin:0 0 6px;font-size:22px;color:#ffd36e;letter-spacing:.04em}
  p{margin:0 0 20px;color:#c8b8b0;font-size:14px}
  ul{list-style:none;margin:0;padding:0;display:grid;gap:14px}
  li{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px;background:#261b2f;border:1px solid #3c2d49;border-radius:10px;flex-wrap:wrap}
  .meta{display:grid;gap:4px;flex:1;min-width:240px}
  .meta strong{font-size:15px;color:#fff5e1}
  .file{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#e5b96b}
  .desc{font-size:12px;color:#b9a9a2}
  .btn{display:inline-block;padding:10px 18px;background:#d98a2b;color:#18101c;font-weight:700;font-size:14px;border-radius:8px;text-decoration:none;white-space:nowrap}
  .btn:hover{background:#f0a342}
  .back{display:inline-block;margin-top:20px;color:#c8b8b0;font-size:13px;text-decoration:none}
  .back:hover{color:#ffd36e}
</style>
</head>
<body>
<main>
  <h1>PROJECT GRIM Ver.10.0 — 配布・バックアップ ZIP</h1>
  <p>NOX LUME STUDIO 正式リリースおよび Asobiai ゲームジャム提出用パッケージ</p>
  <ul>${items.join('')}</ul>
  <a class="back" href="/">← ゲーム画面に戻る</a>
</main>
</body>
</html>`;
  const body = Buffer.from(html, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.byteLength,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(method === 'HEAD' ? undefined : body);
}

async function serveReleaseZip(res, key, method) {
  const meta = RELEASE_DOWNLOADS.get(key);
  if (!meta) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const target = path.resolve(RELEASES_DIR, meta.file);
  if (!target.startsWith(RELEASES_DIR + path.sep)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  let st;
  try {
    st = await fs.stat(target);
    if (!st.isFile()) throw new Error('Not a file');
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Length': st.size,
    'Content-Disposition': `attachment; filename="${meta.file}"`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const stream = createReadStream(target);
  stream.on('error', err => {
    console.error('Download stream error:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end();
  });
  stream.pipe(res);
}

async function serveFile(res, filePath, method) {
  const ext = path.extname(filePath).toLowerCase();
  const base = path.basename(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const data = await fs.readFile(filePath);
  const headers = {
    'Content-Type': contentType,
    'Content-Length': data.byteLength,
    'Cache-Control':
      base === 'sw.js' || base === 'pwa-manifest.json'
        ? 'no-cache, no-store, must-revalidate'
        : 'no-cache',
  };
  if (base === 'sw.js') {
    headers['Service-Worker-Allowed'] = '/';
  }
  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : data);
}

const server = http.createServer(async (req, res) => {
  try {
    const method = req.method || 'GET';
    if (method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET, HEAD, OPTIONS' });
      res.end();
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (pathname === '/downloads' || pathname === '/downloads/') {
      await serveDownloadsPage(res, method);
      return;
    }
    if (pathname.startsWith('/downloads/')) {
      const key = pathname.slice('/downloads/'.length);
      await serveReleaseZip(res, key, method);
      return;
    }

    if (isBlocked(pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolved = path.resolve(__dirname, relPath);
    if (!resolved.startsWith(__dirname + path.sep) && resolved !== path.join(__dirname, 'index.html')) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    try {
      const stat = await fs.stat(resolved);
      if (stat.isFile()) {
        await serveFile(res, resolved, method);
        return;
      }
      if (stat.isDirectory()) {
        const indexInDir = path.join(resolved, 'index.html');
        await serveFile(res, indexInDir, method);
        return;
      }
    } catch {
      if (!path.extname(pathname)) {
        await serveFile(res, path.join(__dirname, 'index.html'), method);
        return;
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  }
});

server.on('error', err => {
  console.error(`Failed to start PROJECT GRIM on ${HOST}:${PORT}:`, err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`PROJECT GRIM running at http://${HOST}:${PORT}`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
