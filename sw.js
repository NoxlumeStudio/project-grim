// PROJECT GRIM — Scoped PWA Service Worker (NOX LUME STUDIO)
// Auto-versioned by scripts/sync-pwa.mjs (`npm run pwa:sync`).
// Uses game-specific cache prefixes so sibling games on GitHub Pages never interfere.

/* __PWA_BUILD_START__ */
const PWA_BUILD = {
  "appId": "nox-lume-project-grim",
  "version": "10.0.0",
  "coreVersion": "10.0.0-3a31d766a0",
  "assetsVersion": "3d54734f77",
  "coreFiles": [
    "./index.html",
    "./style.css",
    "./main.js",
    "./pwa.js",
    "./assets.js",
    "./engine.js",
    "./input.js",
    "./progress.js",
    "./render.js",
    "./sound.js",
    "./stages.js",
    "./story.js",
    "./strings.js",
    "./vfx.js",
    "./manifest.webmanifest",
    "./public/icons/icon-192.png",
    "./public/icons/icon-512.png",
    "./public/icons/icon-maskable-512.png",
    "./public/icons/apple-touch-icon.png"
  ],
  "criticalAssets": [
    "./public/assets/aistudio/grim_clear_27d509c9.webp",
    "./public/assets/aistudio/grim_death_f7177eb8.webp",
    "./public/assets/aistudio/grim_jump_bdf90ccc.webp",
    "./public/assets/aistudio/grim_run_901e672c.webp",
    "./public/assets/aistudio/grim_sack_5b603c47.webp",
    "./public/assets/aistudio/jump_button_529484d7.webp",
    "./public/assets/aistudio/jump_button_pressed_b8d6ce0e.webp",
    "./public/assets/aistudio/logo_987d1df5.webp",
    "./public/assets/aistudio/title_a16f9a20.png"
  ],
  "assetFiles": [
    "./public/assets/aistudio/arrow_8565e7ad.webp",
    "./public/assets/aistudio/axe_2153124d.webp",
    "./public/assets/aistudio/barrelBomb_base_88c023fd.webp",
    "./public/assets/aistudio/barrelBomb_fuse_10de2c20.webp",
    "./public/assets/aistudio/barrel_ea698598.webp",
    "./public/assets/aistudio/boomerang_4d3011ff.webp",
    "./public/assets/aistudio/boulder_397f06eb.webp",
    "./public/assets/aistudio/cannon_b5a37365.webp",
    "./public/assets/aistudio/cannonball_ec59c414.webp",
    "./public/assets/aistudio/captain_defeat_df4f3559.webp",
    "./public/assets/aistudio/captain_run_032343bc.webp",
    "./public/assets/aistudio/chief_defeat_f53c89b3.webp",
    "./public/assets/aistudio/chief_run_485e4667.webp",
    "./public/assets/aistudio/chomp_base_794e4e19.webp",
    "./public/assets/aistudio/chomp_open_d031640f.webp",
    "./public/assets/aistudio/collapse_bridge_3f9af59b.webp",
    "./public/assets/aistudio/collapse_deck_04398256.webp",
    "./public/assets/aistudio/collapse_ice_1f28d063.webp",
    "./public/assets/aistudio/collapse_stone_fae69fac.webp",
    "./public/assets/aistudio/crypt_far_d533365a.webp",
    "./public/assets/aistudio/crypt_fg_7c64581f.webp",
    "./public/assets/aistudio/crypt_mid_525486fa.webp",
    "./public/assets/aistudio/crypt_near_c18bd507.webp",
    "./public/assets/aistudio/domino_f0ac69c7.webp",
    "./public/assets/aistudio/emperor_defeat_df5c4437.webp",
    "./public/assets/aistudio/emperor_run_1cddbc94.webp",
    "./public/assets/aistudio/ending_beb2471b.png",
    "./public/assets/aistudio/executioner_defeat_51b70ecd.webp",
    "./public/assets/aistudio/executioner_run_d064e09c.webp",
    "./public/assets/aistudio/gear_0c6c7417.webp",
    "./public/assets/aistudio/general_defeat_254defed.webp",
    "./public/assets/aistudio/general_run_5a490a37.webp",
    "./public/assets/aistudio/ghostSwarm_88a81cbf.webp",
    "./public/assets/aistudio/goal_gate_c6877816.webp",
    "./public/assets/aistudio/grim_clear_27d509c9.webp",
    "./public/assets/aistudio/grim_death_f7177eb8.webp",
    "./public/assets/aistudio/grim_jump_bdf90ccc.webp",
    "./public/assets/aistudio/grim_run_901e672c.webp",
    "./public/assets/aistudio/grim_sack_5b603c47.webp",
    "./public/assets/aistudio/ground_crypt_35b4488b.webp",
    "./public/assets/aistudio/ground_ice_166037c4.webp",
    "./public/assets/aistudio/ground_jungle_1203b6c5.webp",
    "./public/assets/aistudio/ground_lava_23e354a0.webp",
    "./public/assets/aistudio/ground_palace_b15e2f55.webp",
    "./public/assets/aistudio/ground_tomb_7eac4cf4.webp",
    "./public/assets/aistudio/ground_vault_c8a9a3fd.webp",
    "./public/assets/aistudio/ground_wreck_82be2b83.webp",
    "./public/assets/aistudio/guardian_defeat_41c45b0b.webp",
    "./public/assets/aistudio/guardian_run_f630ee5e.webp",
    "./public/assets/aistudio/gunner_defeat_ba1ede74.webp",
    "./public/assets/aistudio/gunner_run_1a66798d.webp",
    "./public/assets/aistudio/hand_f6d09b04.webp",
    "./public/assets/aistudio/headless_defeat_f3494e63.webp",
    "./public/assets/aistudio/headless_run_750dcb55.webp",
    "./public/assets/aistudio/ice_far_ee306c03.webp",
    "./public/assets/aistudio/ice_fg_71744581.webp",
    "./public/assets/aistudio/ice_mid_16ebe460.webp",
    "./public/assets/aistudio/ice_near_5c3ab029.webp",
    "./public/assets/aistudio/icicle_1493d1f6.webp",
    "./public/assets/aistudio/intro_crypt_7904efe1.webp",
    "./public/assets/aistudio/intro_ice_ea165099.webp",
    "./public/assets/aistudio/intro_jungle_ec3d6daa.webp",
    "./public/assets/aistudio/intro_lava_93778ca7.webp",
    "./public/assets/aistudio/intro_palace_f606baf9.webp",
    "./public/assets/aistudio/intro_tomb_98b0f569.webp",
    "./public/assets/aistudio/intro_vault_6e04ea47.webp",
    "./public/assets/aistudio/intro_wreck_cea1bc89.webp",
    "./public/assets/aistudio/ironBall_01bd73b2.webp",
    "./public/assets/aistudio/jiangshi_defeat_5bc20e38.webp",
    "./public/assets/aistudio/jiangshi_run_33f4dabe.webp",
    "./public/assets/aistudio/jump_button_529484d7.webp",
    "./public/assets/aistudio/jump_button_pressed_b8d6ce0e.webp",
    "./public/assets/aistudio/jungle_far_fb8d8046.webp",
    "./public/assets/aistudio/jungle_fg_125149ce.webp",
    "./public/assets/aistudio/jungle_mid_79fedf8b.webp",
    "./public/assets/aistudio/jungle_near_241e8857.webp",
    "./public/assets/aistudio/keeper_defeat_d6fecc79.webp",
    "./public/assets/aistudio/keeper_run_facc14d8.webp",
    "./public/assets/aistudio/king_defeat_cbfc9b9f.webp",
    "./public/assets/aistudio/king_run_5f2220e4.webp",
    "./public/assets/aistudio/knight_defeat_0eff82a3.webp",
    "./public/assets/aistudio/knight_run_d0d271f5.webp",
    "./public/assets/aistudio/lava_far_d01e1f0e.webp",
    "./public/assets/aistudio/lava_fg_094587f4.webp",
    "./public/assets/aistudio/lava_mid_d946ba73.webp",
    "./public/assets/aistudio/lava_near_b590b7cf.webp",
    "./public/assets/aistudio/logo_987d1df5.webp",
    "./public/assets/aistudio/mage_defeat_aff46b09.webp",
    "./public/assets/aistudio/mage_run_cfa8ec19.webp",
    "./public/assets/aistudio/mask_defeat_69c8726a.webp",
    "./public/assets/aistudio/mask_run_3e4424d0.webp",
    "./public/assets/aistudio/mimic_base_8e4ac7c8.webp",
    "./public/assets/aistudio/mimic_open_c8da5298.webp",
    "./public/assets/aistudio/mummy_defeat_e79f5f01.webp",
    "./public/assets/aistudio/mummy_run_5f15b0d4.webp",
    "./public/assets/aistudio/navigator_defeat_25df3d74.webp",
    "./public/assets/aistudio/navigator_run_8e957c6d.webp",
    "./public/assets/aistudio/palace_far_8fc7a58d.webp",
    "./public/assets/aistudio/palace_fg_038502aa.webp",
    "./public/assets/aistudio/palace_mid_82572ee5.webp",
    "./public/assets/aistudio/palace_near_298a8d45.webp",
    "./public/assets/aistudio/pendulum_hammer_22ea290b.webp",
    "./public/assets/aistudio/pharaoh_defeat_159b3c3f.webp",
    "./public/assets/aistudio/pharaoh_run_f8b161cf.webp",
    "./public/assets/aistudio/pirate_defeat_4b09ee2f.webp",
    "./public/assets/aistudio/pirate_run_eeb083cb.webp",
    "./public/assets/aistudio/pit_cap_ice_666ab37f.webp",
    "./public/assets/aistudio/pit_cap_wood_72ef2ff1.webp",
    "./public/assets/aistudio/poisonArrow_a49fde3a.webp",
    "./public/assets/aistudio/press_47da8b1d.webp",
    "./public/assets/aistudio/priest_defeat_cf1b7996.webp",
    "./public/assets/aistudio/priest_run_5019d28a.webp",
    "./public/assets/aistudio/pulse_2fa78de8.webp",
    "./public/assets/aistudio/sailor_defeat_3f08fa83.webp",
    "./public/assets/aistudio/sailor_run_cccfea0f.webp",
    "./public/assets/aistudio/seesaw_fulcrum_be3e8bc8.webp",
    "./public/assets/aistudio/seesaw_plank_3941cf96.webp",
    "./public/assets/aistudio/shaman_defeat_96fae7ba.webp",
    "./public/assets/aistudio/shaman_run_79c93cb4.webp",
    "./public/assets/aistudio/skull_ecfef54c.webp",
    "./public/assets/aistudio/snake_61777a46.webp",
    "./public/assets/aistudio/snowball_85c4ea12.webp",
    "./public/assets/aistudio/soldier_defeat_58fafe04.webp",
    "./public/assets/aistudio/soldier_run_fc8ae7c1.webp",
    "./public/assets/aistudio/spear_da360b04.webp",
    "./public/assets/aistudio/spear_defeat_737efeff.webp",
    "./public/assets/aistudio/spear_run_8f1d2956.webp",
    "./public/assets/aistudio/spring_base_df492cc3.webp",
    "./public/assets/aistudio/spring_extended_4bfa45a3.webp",
    "./public/assets/aistudio/statueMouth_28f4dac9.webp",
    "./public/assets/aistudio/statue_cb663e53.webp",
    "./public/assets/aistudio/switch_base_56de9211.webp",
    "./public/assets/aistudio/switch_pressed_0167179c.webp",
    "./public/assets/aistudio/title_a16f9a20.png",
    "./public/assets/aistudio/tomb_far_458eec27.webp",
    "./public/assets/aistudio/tomb_fg_48958329.webp",
    "./public/assets/aistudio/tomb_mid_43849ad1.webp",
    "./public/assets/aistudio/tomb_near_67ded675.webp",
    "./public/assets/aistudio/vault_far_68978ba3.webp",
    "./public/assets/aistudio/vault_fg_e8c5ecb5.webp",
    "./public/assets/aistudio/vault_mid_e964ae8c.webp",
    "./public/assets/aistudio/vault_near_94b51ea4.webp",
    "./public/assets/aistudio/viking_defeat_482394a8.webp",
    "./public/assets/aistudio/viking_run_751f0f09.webp",
    "./public/assets/aistudio/warrior_defeat_55960646.webp",
    "./public/assets/aistudio/warrior_run_e598496c.webp",
    "./public/assets/aistudio/wreck_far_ad59ceed.webp",
    "./public/assets/aistudio/wreck_fg_18b98998.webp",
    "./public/assets/aistudio/wreck_mid_11cb137b.webp",
    "./public/assets/aistudio/wreck_near_95b0682f.webp",
    "./public/assets/aistudio/zone_conveyor_88744e7b.webp",
    "./public/assets/aistudio/zone_iceSlip_ffa436fb.webp",
    "./public/assets/aistudio/zone_quicksand_b2fb83ac.webp"
  ]
};
/* __PWA_BUILD_END__ */

const CACHE_PREFIX = 'nox-lume-project-grim-';
const CORE_CACHE = `${CACHE_PREFIX}core-${PWA_BUILD.coreVersion}`;
const ASSETS_CACHE = `${CACHE_PREFIX}assets-${PWA_BUILD.assetsVersion}`;

const CORE_URL_SET = new Set(
  PWA_BUILD.coreFiles.map(p => new URL(p, self.registration.scope).pathname),
);
const INDEX_URL = new URL('./index.html', self.registration.scope).href;
const MANIFEST_META_PATH = new URL('./pwa-manifest.json', self.registration.scope).pathname;

let warmRunning = false;

function isSameScope(url) {
  return url.origin === self.location.origin && url.href.startsWith(self.registration.scope);
}

function isAssetPath(pathname) {
  const scopePath = new URL(self.registration.scope).pathname;
  const rel = pathname.startsWith(scopePath) ? pathname.slice(scopePath.length) : pathname;
  return rel.startsWith('public/assets/');
}

async function precacheCore() {
  const cache = await caches.open(CORE_CACHE);
  // Fetch each core file bypassing HTTP cache so a new SW never captures stale code.
  // If any core file fails to fetch, throw so installation aborts and the previous SW remains active!
  const tasks = PWA_BUILD.coreFiles.map(async relPath => {
    const absUrl = new URL(relPath, self.registration.scope).href;
    const response = await fetch(new Request(absUrl, { cache: 'reload' }));
    if (!response || !response.ok) {
      throw new Error(`Core precache failed (${response?.status ?? 'network'}): ${relPath}`);
    }
    await cache.put(absUrl, response.clone());
  });
  await Promise.all(tasks);

  // Best-effort precache of critical UI/title imagery so offline boot has full visuals immediately.
  if (PWA_BUILD.criticalAssets.length > 0) {
    try {
      const assetCache = await caches.open(ASSETS_CACHE);
      await Promise.allSettled(
        PWA_BUILD.criticalAssets.map(async relPath => {
          const absUrl = new URL(relPath, self.registration.scope).href;
          const existing = await assetCache.match(absUrl);
          if (existing) return;
          const res = await fetch(absUrl);
          if (res && res.ok) await assetCache.put(absUrl, res.clone());
        }),
      );
    } catch {
      // Non-fatal: critical assets can still be fetched/cached on demand.
    }
  }
}

async function cleanupOldCaches() {
  const keys = await caches.keys();
  await Promise.all(
    keys.map(key => {
      // STRICT ISOLATION: only ever touch caches owned by PROJECT GRIM
      if (!key.startsWith(CACHE_PREFIX)) return Promise.resolve();
      if (key === CORE_CACHE || key === ASSETS_CACHE) return Promise.resolve();
      return caches.delete(key);
    }),
  );
}

async function hasStorageHeadroom(minFreeBytes = 25 * 1024 * 1024) {
  try {
    if (!self.navigator?.storage?.estimate) return true;
    const { quota, usage } = await self.navigator.storage.estimate();
    if (typeof quota === 'number' && typeof usage === 'number' && quota > 0) {
      return quota - usage >= minFreeBytes;
    }
  } catch {
    // Ignore estimate failure and proceed cautiously
  }
  return true;
}

async function warmAssetsInBackground() {
  if (warmRunning || PWA_BUILD.assetFiles.length === 0) return;
  warmRunning = true;
  try {
    if (!(await hasStorageHeadroom())) return;
    const cache = await caches.open(ASSETS_CACHE);
    const total = PWA_BUILD.assetFiles.length;
    let cachedCount = 0;
    const BATCH = 4;

    for (let i = 0; i < total; i += BATCH) {
      const slice = PWA_BUILD.assetFiles.slice(i, i + BATCH);
      let quotaHit = false;
      await Promise.allSettled(
        slice.map(async relPath => {
          const absUrl = new URL(relPath, self.registration.scope).href;
          const existing = await cache.match(absUrl);
          if (existing) {
            cachedCount++;
            return;
          }
          const res = await fetch(absUrl);
          if (!res || !res.ok) return;
          try {
            await cache.put(absUrl, res.clone());
            cachedCount++;
          } catch (err) {
            if (err && err.name === 'QuotaExceededError') quotaHit = true;
          }
        }),
      );
      if (quotaHit) break;
    }

    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      client.postMessage({
        type: 'WARM_COMPLETE',
        cached: cachedCount,
        total,
        assetsVersion: PWA_BUILD.assetsVersion,
      });
    }
  } finally {
    warmRunning = false;
  }
}

self.addEventListener('install', event => {
  event.waitUntil(precacheCore());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    cleanupOldCaches().then(() => self.clients.claim()),
  );
});

self.addEventListener('message', event => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'WARM_ASSETS') {
    event.waitUntil(warmAssetsInBackground());
  } else if (data.type === 'GET_VERSION' && event.ports?.[0]) {
    event.ports[0].postMessage({
      appId: PWA_BUILD.appId,
      version: PWA_BUILD.version,
      coreVersion: PWA_BUILD.coreVersion,
      assetsVersion: PWA_BUILD.assetsVersion,
    });
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (!isSameScope(url)) return;

  // Never cache local dev download helper endpoints
  const scopePath = new URL(self.registration.scope).pathname;
  const relPath = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : url.pathname;
  if (relPath.startsWith('downloads')) return;

  // 1) Navigation requests -> serve active build's cached index.html atomically
  //    (prevents HTML/JS version mismatch and gives instant offline boot).
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const coreCache = await caches.open(CORE_CACHE);
        const cached = await coreCache.match(INDEX_URL, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) await coreCache.put(INDEX_URL, fresh.clone());
          return fresh;
        } catch {
          return new Response('Offline — PROJECT GRIM is not cached yet.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })(),
    );
    return;
  }

  // 2) pwa-manifest.json -> Network-First (used for lightweight version checks)
  if (url.pathname === MANIFEST_META_PATH) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(async () => {
        const cache = await caches.open(CORE_CACHE);
        return (await cache.match(req, { ignoreSearch: true })) || Response.error();
      }),
    );
    return;
  }

  // 3) Core app shell files (HTML/CSS/JS/manifest/icons) -> Atomic Cache-First from active CORE_CACHE
  if (CORE_URL_SET.has(url.pathname)) {
    const cleanUrl = `${url.origin}${url.pathname}`;
    event.respondWith(
      (async () => {
        const coreCache = await caches.open(CORE_CACHE);
        const cached = await coreCache.match(cleanUrl, { ignoreSearch: true });
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          try {
            await coreCache.put(cleanUrl, fresh.clone());
          } catch { /* ignore quota errors */ }
        }
        return fresh;
      })(),
    );
    return;
  }

  // 4) Game media assets -> Cache-First in versioned ASSETS_CACHE with graceful quota handling
  if (isAssetPath(url.pathname)) {
    const cleanUrl = `${url.origin}${url.pathname}`;
    event.respondWith(
      (async () => {
        const assetCache = await caches.open(ASSETS_CACHE);
        const cached = await assetCache.match(cleanUrl);
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            try {
              await assetCache.put(cleanUrl, fresh.clone());
            } catch {
              // Storage quota exceeded: still return the fetched asset without breaking gameplay
            }
          }
          return fresh;
        } catch {
          return Response.error();
        }
      })(),
    );
  }
});
