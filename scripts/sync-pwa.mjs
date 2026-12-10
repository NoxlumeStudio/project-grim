#!/usr/bin/env node
// Automatically synchronizes PROJECT GRIM's PWA Service Worker (sw.js) and
// pwa-manifest.json with content hashes of all core code & referenced assets.
// Run `npm run pwa:sync` (or `npm run build`) before deploying updates to GitHub Pages.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CORE_FILES = [
  './index.html',
  './style.css',
  './main.js',
  './pwa.js',
  './assets.js',
  './engine.js',
  './input.js',
  './progress.js',
  './render.js',
  './sound.js',
  './stages.js',
  './story.js',
  './strings.js',
  './vfx.js',
  './manifest.webmanifest',
  './public/icons/icon-192.png',
  './public/icons/icon-512.png',
  './public/icons/icon-maskable-512.png',
  './public/icons/apple-touch-icon.png',
];

const CRITICAL_ASSET_PATTERNS = [
  /title_/,
  /logo_/,
  /jump/,
  /grim_/,
];

function sha256File(relPath) {
  const full = path.resolve(ROOT, relPath);
  const buf = fs.readFileSync(full);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function collectAssetFiles() {
  const assetsSrc = fs.readFileSync(path.join(ROOT, 'assets.js'), 'utf8');
  const found = new Set();
  for (const match of assetsSrc.matchAll(/['"](\.\/public\/assets\/[^'"]+)['"]/g)) {
    const rel = match[1];
    if (fs.existsSync(path.resolve(ROOT, rel))) {
      found.add(rel);
    }
  }
  return [...found].sort();
}

function buildMetadata() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const version = pkg.version || '10.0.0';

  const coreHasher = crypto.createHash('sha256');
  coreHasher.update(version);
  for (const rel of CORE_FILES) {
    if (!fs.existsSync(path.resolve(ROOT, rel))) {
      throw new Error(`Missing required PWA core file: ${rel}`);
    }
    coreHasher.update(rel);
    coreHasher.update(sha256File(rel));
  }
  const coreHash = coreHasher.digest('hex').slice(0, 10);

  const assetFiles = collectAssetFiles();
  const assetsHasher = crypto.createHash('sha256');
  let totalAssetBytes = 0;
  for (const rel of assetFiles) {
    const st = fs.statSync(path.resolve(ROOT, rel));
    totalAssetBytes += st.size;
    assetsHasher.update(rel);
    assetsHasher.update(String(st.size));
    assetsHasher.update(sha256File(rel));
  }
  const assetsHash = assetsHasher.digest('hex').slice(0, 10);

  const criticalAssets = assetFiles.filter(rel => CRITICAL_ASSET_PATTERNS.some(re => re.test(rel)));

  return {
    appId: 'nox-lume-project-grim',
    version,
    coreVersion: `${version}-${coreHash}`,
    assetsVersion: assetsHash,
    coreFiles: CORE_FILES,
    criticalAssets,
    assetFiles,
    stats: {
      coreCount: CORE_FILES.length,
      criticalAssetCount: criticalAssets.length,
      assetCount: assetFiles.length,
      totalAssetMb: +(totalAssetBytes / (1024 * 1024)).toFixed(2),
    },
  };
}

function renderSwBuildBlock(meta) {
  const payload = {
    appId: meta.appId,
    version: meta.version,
    coreVersion: meta.coreVersion,
    assetsVersion: meta.assetsVersion,
    coreFiles: meta.coreFiles,
    criticalAssets: meta.criticalAssets,
    assetFiles: meta.assetFiles,
  };
  return `/* __PWA_BUILD_START__ */\nconst PWA_BUILD = ${JSON.stringify(payload, null, 2)};\n/* __PWA_BUILD_END__ */`;
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const meta = buildMetadata();
  const swPath = path.join(ROOT, 'sw.js');
  const swSrc = fs.readFileSync(swPath, 'utf8');
  const blockRe = /\/\* __PWA_BUILD_START__ \*\/[\s\S]*?\/\* __PWA_BUILD_END__ \*\//;
  if (!blockRe.test(swSrc)) {
    throw new Error('sw.js is missing __PWA_BUILD_START__ / __PWA_BUILD_END__ markers.');
  }

  const nextSw = swSrc.replace(blockRe, renderSwBuildBlock(meta));
  const nextManifestJson = JSON.stringify(
    {
      appId: meta.appId,
      version: meta.version,
      coreVersion: meta.coreVersion,
      assetsVersion: meta.assetsVersion,
      stats: meta.stats,
    },
    null,
    2,
  ) + '\n';

  const metaPath = path.join(ROOT, 'pwa-manifest.json');
  const currentMeta = fs.existsSync(metaPath) ? fs.readFileSync(metaPath, 'utf8') : '';

  if (checkOnly) {
    if (nextSw !== swSrc || nextManifestJson !== currentMeta) {
      console.error('PWA sync out of date! Run `npm run pwa:sync` to update sw.js and pwa-manifest.json.');
      process.exit(1);
    }
    console.log(`PWA sync verified: core=${meta.coreVersion} assets=${meta.assetsVersion} (${meta.stats.assetCount} assets)`);
    return;
  }

  fs.writeFileSync(swPath, nextSw, 'utf8');
  fs.writeFileSync(metaPath, nextManifestJson, 'utf8');
  console.log(
    `PWA synced: core=${meta.coreVersion} | assets=${meta.assetsVersion} | coreFiles=${meta.stats.coreCount} | assets=${meta.stats.assetCount} (${meta.stats.totalAssetMb} MB)`,
  );
}

main();
