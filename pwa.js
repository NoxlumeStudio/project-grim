// PROJECT GRIM — PWA Install, Auto-Update, Offline & Mobile Standalone Controller
// Maintains full compatibility with GitHub Pages subpath hosting, standard browser play,
// desktop/browser Fullscreen API, and iPhone/Android PWA standalone launches.

export function isPwaMode() {
  try {
    return Boolean(
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
      window.matchMedia?.('(display-mode: minimal-ui)')?.matches ||
      window.navigator.standalone === true,
    );
  } catch {
    return false;
  }
}

export function isIosDevice() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
}

export function isSmartphoneDevice() {
  const ua = navigator.userAgent || '';
  const mobileUa = /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile Safari/i.test(ua);
  const coarse = Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches || (navigator.maxTouchPoints || 0) > 0,
  );
  const shortSide = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
  return mobileUa || (coarse && shortSide <= 540);
}

export function isMobilePwaMode() {
  return isPwaMode() && isSmartphoneDevice();
}

export async function tryLockLandscapeForMobilePwa() {
  if (!isMobilePwaMode()) return false;
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('landscape');
      return true;
    }
  } catch {
    // Expected on iOS Safari and browsers that require fullscreen/unsupported orientation lock.
  }
  return false;
}

export function initPwa({
  getScene,
  onEnvironmentChange,
  onNotice,
  onUiClick,
}) {
  const $ = id => document.getElementById(id);
  const installBtn = $('btn-install-pwa');
  const iosModal = $('pwa-install-modal');
  const iosModalClose = $('pwa-install-close');
  const updateBar = $('pwa-update-bar');
  const updateNowBtn = $('pwa-update-now');
  const updateLaterBtn = $('pwa-update-later');
  const offlineBadge = $('offline-badge');

  let deferredPrompt = null;
  let installed = isPwaMode();
  let swRegistration = null;
  let waitingWorker = null;
  let updateDismissed = false;
  let reloadingForUpdate = false;
  let lastUpdateCheckAt = 0;
  let orientationLockRetried = false;

  const isSafeSceneForUpdate = () => {
    const s = getScene?.() || 'title';
    return s === 'title' || s === 'cleared' || s === 'failed' || s === 'ending';
  };

  function syncRuntimeFlags() {
    const pwa = isPwaMode();
    const mobilePwa = isMobilePwaMode();
    if (pwa) installed = true;
    document.documentElement.dataset.pwa = String(pwa);
    document.documentElement.dataset.standalone = String(pwa);
    document.documentElement.dataset.mobilePwa = String(mobilePwa);
    syncInstallButton();
    onEnvironmentChange?.({ pwa, mobilePwa });
  }

  function syncInstallButton() {
    if (!installBtn) return;
    const onTitle = (getScene?.() || 'title') === 'title';
    const pwa = isPwaMode();
    const canShowNative = Boolean(deferredPrompt);
    const canShowIosGuide = isIosDevice() && !pwa;
    const shouldShow = onTitle && !pwa && !installed && (canShowNative || canShowIosGuide);
    installBtn.hidden = !shouldShow;
  }

  function syncUpdateBanner() {
    if (!updateBar) return;
    const shouldShow = Boolean(waitingWorker) && !updateDismissed && isSafeSceneForUpdate();
    updateBar.hidden = !shouldShow;
  }

  function syncOfflineBadge() {
    if (!offlineBadge) return;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    offlineBadge.hidden = !offline;
  }

  function openIosGuide() {
    if (!iosModal) return;
    iosModal.hidden = false;
    iosModalClose?.focus?.();
  }

  function closeIosGuide() {
    if (!iosModal) return;
    iosModal.hidden = true;
  }

  async function handleInstallClick() {
    onUiClick?.();
    if (isPwaMode() || installed) {
      syncInstallButton();
      return;
    }
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          installed = true;
          onNotice?.('ホーム画面へのインストールを開始しました。', 3200);
        }
      } catch {
        // User dismissed or browser blocked prompt; browser play remains unaffected.
      } finally {
        syncInstallButton();
      }
      return;
    }
    if (isIosDevice()) {
      openIosGuide();
    }
  }

  function applyPendingUpdate() {
    onUiClick?.();
    if (!waitingWorker) {
      syncUpdateBanner();
      return;
    }
    if (updateNowBtn) {
      updateNowBtn.disabled = true;
      updateNowBtn.textContent = '更新中…';
    }
    try {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      window.location.reload();
    }
  }

  function scheduleWarmAssets(worker) {
    if (!worker || navigator.onLine === false) return;
    const runWarm = () => {
      try {
        worker.postMessage({ type: 'WARM_ASSETS' });
      } catch {
        // Non-fatal
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(runWarm, { timeout: 3500 });
    } else {
      setTimeout(runWarm, 2200);
    }
  }

  async function checkForUpdate(force = false) {
    if (!swRegistration || navigator.onLine === false) return;
    const nowMs = Date.now();
    if (!force && nowMs - lastUpdateCheckAt < 60_000) return;
    lastUpdateCheckAt = nowMs;
    try {
      await swRegistration.update();
    } catch {
      // Offline or transient network error: keep playing current cached build safely.
    }
  }

  function trackRegistration(reg) {
    swRegistration = reg;

    if (reg.waiting && navigator.serviceWorker.controller) {
      waitingWorker = reg.waiting;
      syncUpdateBanner();
    }

    if (reg.active) {
      scheduleWarmAssets(reg.active);
    }

    reg.addEventListener('updatefound', () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed') {
          if (navigator.serviceWorker.controller) {
            // New build downloaded completely while old build is running — wait for safe screen!
            waitingWorker = reg.waiting || installing;
            updateDismissed = false;
            syncUpdateBanner();
          } else {
            // First-ever install finished: warm remaining stage assets for offline play.
            scheduleWarmAssets(reg.active || installing);
          }
        }
      });
    });
  }

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isSecure =
      window.isSecureContext ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1';
    if (!isSecure) return;

    try {
      // Scoped strictly to './' so other games on the same GitHub Pages domain are untouched.
      // updateViaCache: 'none' guarantees browsers always check the latest sw.js on GitHub Pages.
      const reg = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none',
      });
      trackRegistration(reg);
      void checkForUpdate(true);
    } catch {
      // SW registration may fail in private browsing or restricted iframes; normal play still works.
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadingForUpdate) return;
      // Only auto-reload when user explicitly confirmed update (or on safe screen right after switch).
      if (isSafeSceneForUpdate()) {
        reloadingForUpdate = true;
        window.location.reload();
      }
    });
  }

  // Wire Install button & iOS guide modal
  installBtn?.addEventListener('click', e => {
    e.stopPropagation();
    installBtn.blur();
    void handleInstallClick();
  });

  iosModalClose?.addEventListener('click', e => {
    e.stopPropagation();
    onUiClick?.();
    closeIosGuide();
  });

  iosModal?.addEventListener('click', e => {
    if (e.target === iosModal) {
      e.stopPropagation();
      closeIosGuide();
    }
  });

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' && iosModal && !iosModal.hidden) {
      e.preventDefault();
      e.stopPropagation();
      closeIosGuide();
    }
  });

  // Wire Update banner actions
  updateNowBtn?.addEventListener('click', e => {
    e.stopPropagation();
    updateNowBtn.blur();
    applyPendingUpdate();
  });

  updateLaterBtn?.addEventListener('click', e => {
    e.stopPropagation();
    onUiClick?.();
    updateLaterBtn.blur();
    updateDismissed = true;
    syncUpdateBanner();
  });

  // Browser install lifecycle events
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    closeIosGuide();
    syncRuntimeFlags();
    onNotice?.('PROJECT GRIM をインストールしました！', 3400);
  });

  // Display-mode changes (e.g. launching/transitioning into standalone window)
  for (const mqStr of ['(display-mode: standalone)', '(display-mode: fullscreen)']) {
    const mq = window.matchMedia?.(mqStr);
    mq?.addEventListener?.('change', syncRuntimeFlags);
  }

  // Connectivity & lifecycle update checks
  window.addEventListener('online', () => {
    syncOfflineBadge();
    void checkForUpdate(true);
    if (swRegistration?.active) scheduleWarmAssets(swRegistration.active);
  });
  window.addEventListener('offline', syncOfflineBadge);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncRuntimeFlags();
      syncOfflineBadge();
      void checkForUpdate(false);
      if (isMobilePwaMode()) void tryLockLandscapeForMobilePwa();
    }
  });

  // Periodic update check every 30 minutes for long-running desktop/mobile PWA sessions
  setInterval(() => {
    if (!document.hidden) void checkForUpdate(false);
  }, 30 * 60 * 1000);

  // Attempt landscape lock immediately on mobile PWA launch, plus once on first user gesture if needed
  if (isMobilePwaMode()) {
    void tryLockLandscapeForMobilePwa();
    const retryOrientationLock = () => {
      if (orientationLockRetried) return;
      orientationLockRetried = true;
      void tryLockLandscapeForMobilePwa();
      window.removeEventListener('pointerdown', retryOrientationLock);
    };
    window.addEventListener('pointerdown', retryOrientationLock, { passive: true });
  }

  // Politely request persistent storage (protects localStorage saves & offline cache from eviction)
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Optional API
  }

  syncRuntimeFlags();
  syncOfflineBadge();
  syncUpdateBanner();
  void registerServiceWorker();

  return {
    isPwaMode,
    isMobilePwaMode,
    onSceneChange() {
      syncInstallButton();
      syncUpdateBanner();
      if (iosModal && !iosModal.hidden && (getScene?.() || 'title') !== 'title') {
        closeIosGuide();
      }
    },
    syncEnvironment: syncRuntimeFlags,
    checkForUpdate,
  };
}
