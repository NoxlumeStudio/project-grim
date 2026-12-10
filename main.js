import { STAGES } from './stages.js?v=20261210-1';
import { advance, start, STEP, summarizeFailure } from './engine.js?v=20261210-1';
import { draw, VIEW } from './render.js?v=20261210-1';
import { ui } from './strings.js?v=20261210-1';
import { readProgress, remember, rememberCurrent, readSettings, saveSettings } from './progress.js?v=20261210-1';
import { Sound } from './sound.js?v=20261210-1';
import { bindInput } from './input.js?v=20261210-1';
import { assets, getPanelCandidates, normalizeEntry, preloadAsset, resolvePanelAsset } from './assets.js?v=20261210-1';
import { VfxSystem, classifyCause } from './vfx.js?v=20261210-1';
import { TITLE_COPY, ENDING_STORY, getStageStory, countCollectedRelics } from './story.js?v=20261210-1';
import { initPwa, isMobilePwaMode, isPwaMode } from './pwa.js?v=20261210-1';

const $ = id => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d');
const audio = new Sound();
const vfx = new VfxSystem();
const progress = readProgress(STAGES.length);
const settings = readSettings();
audio.applySettings(settings);

let index = progress.current;
let stage = STAGES[index];
let scene = 'title';
let run;
let paused = false;
let queued = false;
let accumulation = 0;
let last = 0;
let now = 0;
let effects = [];
let combo = 0;
let comboType = 'hit';
let comboCauseLabel = '';
let comboUntil = 0;
let lastDefeatAt = -10;
const RETRY_DELAY = 0.32;
let retryAt = 0;
const ENDING_HOLD = 1.05;
let endingReadyAt = 0;
let pressUntil = 0;
let slowMoUntil = 0;
let shakePower = 0;
let shakeUntil = 0;
let camOffset = 0;
let retryHighlightStage = -1;
let retryHints = [];
const introducedStages = new Set();
let prevRem = -1;
let prevHp = -1;
let firstCausalDefeatShown = false;

document.title = `${ui.title} — ${ui.genre} | NOX LUME STUDIO`;

function triggerShake(power, duration = 0.14) {
  if (!settings.shake) return;
  if (power >= shakePower || now >= shakeUntil) {
    shakePower = Math.min(4.5, power);
    shakeUntil = now + duration;
  }
}

function pulseHud(el) {
  if (!el) return;
  el.classList.remove('hud-pop');
  void el.offsetWidth;
  el.classList.add('hud-pop');
}

function setPaused(nextPaused) {
  if (scene !== 'play' && scene !== 'paused') return;
  paused = Boolean(nextPaused);
  const pauseBtn = $('toggle-pause');
  if (pauseBtn) {
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.dataset.paused = String(paused);
  }
  audio.setPaused(paused);
  if (paused) {
    queued = false;
    accumulation = 0;
    panel('paused', ui.stage(index), ui.pauseTitle, ui.pauseStory, ui.resumePlay);
    $('hud').hidden = false;
    $('toggle-pause').hidden = false;
    if ($('btn-title')) $('btn-title').hidden = false;
  } else {
    scene = 'play';
    $('panel').hidden = true;
    $('hud').hidden = false;
    $('jump-controls').hidden = false;
    last = performance.now() / 1000;
  }
}

function returnToTitle() {
  if (scene === 'title') return;
  audio.music(null);
  inputController?.reset();
  title();
}

let pwaController = null;
let fsNoticeTimer = 0;

function isStandaloneMode() {
  return isPwaMode();
}

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function isFullscreenSupported() {
  const root = document.documentElement;
  if (!root) return false;
  const hasRequest = typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function';
  if (!hasRequest) return false;
  if (typeof document.fullscreenEnabled === 'boolean') return document.fullscreenEnabled;
  if (typeof document.webkitFullscreenEnabled === 'boolean') return document.webkitFullscreenEnabled;
  return true;
}

function showFsNotice(message, durationMs = 3600) {
  const el = $('fs-notice');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  if (fsNoticeTimer) clearTimeout(fsNoticeTimer);
  fsNoticeTimer = setTimeout(() => {
    el.hidden = true;
    fsNoticeTimer = 0;
  }, durationMs);
}

function syncFullscreenButtonsVisibility() {
  const titleBtn = $('btn-fullscreen-title');
  const headerBtn = $('toggle-fullscreen');
  const hideForMobilePwa = isMobilePwaMode();
  const onTitle = scene === 'title';
  if (titleBtn) titleBtn.hidden = hideForMobilePwa || !onTitle;
  if (headerBtn) headerBtn.hidden = hideForMobilePwa || onTitle;
}

function syncFullscreenUi() {
  const active = Boolean(getFullscreenElement());
  const label = active ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  const titleText = active ? '全画面表示を解除' : '全画面表示に切り替え';
  document.documentElement.dataset.fullscreen = String(active);
  document.documentElement.dataset.standalone = String(isStandaloneMode());

  for (const id of ['btn-fullscreen-title', 'toggle-fullscreen']) {
    const btn = $(id);
    if (!btn) continue;
    btn.dataset.fullscreen = String(active);
    btn.setAttribute('aria-pressed', String(active));
    btn.title = titleText;
    const labelEl = btn.querySelector('.fs-label');
    if (labelEl) labelEl.textContent = label;
  }
  syncFullscreenButtonsVisibility();
}

async function toggleFullscreen() {
  try {
    audio.unlock();
    audio.play('ui_click');
  } catch {
    // Audio playback must never block fullscreen toggling
  }

  if (getFullscreenElement()) {
    try {
      if (typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen();
      } else if (typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen();
      }
    } catch {
      showFsNotice('全画面表示を解除できませんでした。ESCキーなどをお試しください。');
    } finally {
      syncFullscreenUi();
      scheduleResizeBurst();
    }
    return;
  }

  if (isStandaloneMode()) {
    showFsNotice('ホーム画面Webアプリとして全画面表示中です。', 3000);
    return;
  }

  if (!isFullscreenSupported()) {
    const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
    showFsNotice(
      isIos
        ? 'iPhoneでは共有メニューの「ホーム画面に追加」から全画面で起動できます（通常表示のままプレイ可能です）。'
        : 'このブラウザーは全画面表示に非対応です（通常表示のままプレイできます）。',
      4600,
    );
    return;
  }

  const root = document.documentElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      try {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } catch (err) {
        if (err && err.name === 'TypeError') {
          await root.requestFullscreen();
        } else {
          throw err;
        }
      }
    } else if (typeof root.webkitRequestFullscreen === 'function') {
      root.webkitRequestFullscreen();
    }
  } catch {
    showFsNotice('全画面表示に切り替えられませんでした（通常表示のままプレイできます）。', 3800);
  } finally {
    syncFullscreenUi();
    scheduleResizeBurst();
  }
}

function bindFullscreenControls() {
  for (const id of ['btn-fullscreen-title', 'toggle-fullscreen']) {
    const btn = $(id);
    if (!btn) continue;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      btn.blur();
      void toggleFullscreen();
    });
  }
  const onFsChange = () => {
    inputController?.reset();
    syncFullscreenUi();
    scheduleResizeBurst();
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  document.addEventListener('fullscreenerror', () => {
    syncFullscreenUi();
    showFsNotice('全画面表示に切り替えられませんでした（通常表示のままプレイできます）。', 3800);
  });
  document.addEventListener('webkitfullscreenerror', () => {
    syncFullscreenUi();
    showFsNotice('全画面表示に切り替えられませんでした（通常表示のままプレイできます）。', 3800);
  });
  syncFullscreenUi();
}

function bindSettingsControls() {
  const pauseBtn = $('toggle-pause');
  const titleBtn = $('btn-title');
  const actionTitleBtn = $('action-title');
  const muteBtn = $('toggle-mute');
  const bgmInput = $('vol-bgm');
  const sfxInput = $('vol-sfx');
  const shakeBtn = $('toggle-shake');

  const syncUi = () => {
    if (muteBtn) {
      muteBtn.textContent = settings.muted ? '🔇' : '🔊';
      muteBtn.dataset.off = String(settings.muted);
    }
    if (bgmInput) bgmInput.value = String(Math.round(settings.bgmVolume * 100));
    if (sfxInput) sfxInput.value = String(Math.round(settings.sfxVolume * 100));
    if (shakeBtn) {
      shakeBtn.textContent = settings.shake ? '揺れON' : '揺れOFF';
      shakeBtn.dataset.off = String(!settings.shake);
    }
  };
  syncUi();

  pauseBtn?.addEventListener('click', e => {
    e.stopPropagation();
    audio.unlock();
    audio.play('ui_click');
    setPaused(!paused);
    pauseBtn.blur();
  });

  titleBtn?.addEventListener('click', e => {
    e.stopPropagation();
    audio.unlock();
    audio.play('ui_click');
    returnToTitle();
    titleBtn.blur();
  });

  actionTitleBtn?.addEventListener('click', e => {
    e.stopPropagation();
    audio.unlock();
    audio.play('ui_click');
    returnToTitle();
    actionTitleBtn.blur();
  });

  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (scene === 'play' || scene === 'paused') {
        e.preventDefault();
        audio.unlock();
        audio.play('ui_click');
        setPaused(!paused);
      }
    }
  });

  muteBtn?.addEventListener('click', e => {
    e.stopPropagation();
    audio.unlock();
    settings.muted = !settings.muted;
    audio.applySettings(settings);
    saveSettings(settings);
    syncUi();
    muteBtn.blur();
  });

  bgmInput?.addEventListener('input', () => {
    audio.unlock();
    settings.bgmVolume = Number(bgmInput.value) / 100;
    if (settings.muted && settings.bgmVolume > 0) settings.muted = false;
    audio.applySettings(settings);
    saveSettings(settings);
    syncUi();
  });
  bgmInput?.addEventListener('change', () => bgmInput.blur());

  sfxInput?.addEventListener('input', () => {
    audio.unlock();
    settings.sfxVolume = Number(sfxInput.value) / 100;
    if (settings.muted && settings.sfxVolume > 0) settings.muted = false;
    audio.applySettings(settings);
    saveSettings(settings);
    syncUi();
  });
  sfxInput?.addEventListener('change', () => {
    audio.play('switch');
    sfxInput.blur();
  });

  shakeBtn?.addEventListener('click', e => {
    e.stopPropagation();
    settings.shake = !settings.shake;
    if (!settings.shake) shakePower = 0;
    saveSettings(settings);
    syncUi();
    shakeBtn.blur();
  });
}

function renderStageSelect() {
  const wrap = $('stage-select');
  if (scene !== 'title') {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  wrap.innerHTML = '';
  for (let i = 0; i < STAGES.length; i++) {
    const unlocked = i <= progress.highest;
    const cleared = progress.cleared.includes(i);
    const active = i === index;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-chip';
    btn.dataset.uiControl = 'true';
    btn.dataset.active = String(active);
    btn.dataset.cleared = String(cleared);
    btn.dataset.locked = String(!unlocked);
    btn.disabled = !unlocked;
    btn.textContent = i === 7 ? 'FINAL' : `ST${i + 1}`;
    btn.title = unlocked ? STAGES[i].name : `${STAGES[i].name}（未解放）`;
    if (unlocked) {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        audio.unlock();
        audio.play('ui_click');
        index = i;
        stage = STAGES[index];
        rememberCurrent(progress, index, STAGES.length);
        btn.blur();
        title();
      });
    }
    wrap.appendChild(btn);
  }
}

function syncTitleLogo(mode) {
  const logoEl = $('title-logo');
  const headingEl = $('heading');
  const logoAsset = mode === 'title' ? normalizeEntry(assets.ui?.logo) : null;
  if (logoEl && logoAsset) {
    try {
      logoEl.onerror = () => {
        logoEl.hidden = true;
        if (headingEl) headingEl.hidden = false;
      };
      logoEl.onload = () => {
        if (scene === 'title') {
          logoEl.hidden = false;
          if (headingEl) headingEl.hidden = true;
        }
      };
      logoEl.src = new URL(logoAsset.src, import.meta.url).href;
      logoEl.alt = logoAsset.alt || ui.title;
      const loaded = logoEl.complete && logoEl.naturalWidth > 0;
      logoEl.hidden = !loaded;
      if (headingEl) headingEl.hidden = loaded;
    } catch {
      logoEl.hidden = true;
      if (headingEl) headingEl.hidden = false;
    }
  } else {
    if (logoEl) logoEl.hidden = true;
    if (headingEl) headingEl.hidden = false;
  }
}

function syncJumpButtonArtwork() {
  const jumpEl = $('jump');
  const baseAsset = normalizeEntry(assets.ui?.jumpButton);
  const pressedAsset = normalizeEntry(assets.ui?.jumpButtonPressed);
  if (!jumpEl || !baseAsset) {
    if (jumpEl) delete jumpEl.dataset.hasArt;
    return;
  }
  try {
    const baseUrl = new URL(baseAsset.src, import.meta.url).href;
    const pressedUrl = pressedAsset ? new URL(pressedAsset.src, import.meta.url).href : null;
    const baseImg = new Image();
    const applyBase = () => {
      jumpEl.style.setProperty('--jump-img', `url("${baseUrl}")`);
      if (!jumpEl.style.getPropertyValue('--jump-img-pressed')) {
        jumpEl.style.setProperty('--jump-img-pressed', `url("${baseUrl}")`);
      }
      jumpEl.dataset.hasArt = 'true';
    };
    baseImg.onload = applyBase;
    baseImg.onerror = () => {
      delete jumpEl.dataset.hasArt;
    };
    baseImg.src = baseUrl;
    if (baseImg.complete && baseImg.naturalWidth > 0) applyBase();

    if (pressedUrl) {
      const pressedImg = new Image();
      const applyPressed = () => {
        jumpEl.style.setProperty('--jump-img-pressed', `url("${pressedUrl}")`);
      };
      pressedImg.onload = applyPressed;
      pressedImg.src = pressedUrl;
      if (pressedImg.complete && pressedImg.naturalWidth > 0) applyPressed();
    }
  } catch {
    delete jumpEl.dataset.hasArt;
  }
}

function setPanelCallout(el, label, text) {
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.hidden = false;
  el.textContent = '';
  const tag = document.createElement('strong');
  tag.textContent = label;
  el.appendChild(tag);
  el.appendChild(document.createTextNode(text));
}

function panel(mode, eyebrow, heading, story, action, extra = null) {
  scene = mode;
  const panelEl = $('panel');
  panelEl.hidden = false;
  panelEl.dataset.mode = mode;
  if (extra?.stageRole) panelEl.dataset.stageRole = extra.stageRole;
  else delete panelEl.dataset.stageRole;
  $('eyebrow').textContent = eyebrow;
  $('eyebrow').hidden = !eyebrow;
  $('heading').textContent = heading;
  const metaEl = $('panel-meta');
  if (metaEl) {
    metaEl.textContent = extra?.meta || '';
    metaEl.hidden = !extra?.meta;
  }
  const storyEl = $('story');
  storyEl.textContent = story || '';
  storyEl.hidden = !story;
  const quoteEl = $('panel-quote');
  if (quoteEl) {
    quoteEl.textContent = extra?.quote || '';
    quoteEl.hidden = !extra?.quote;
  }
  setPanelCallout($('panel-controls'), '基本操作', extra?.controls);
  setPanelCallout($('panel-hint'), '攻略ヒント', extra?.hint);
  const finaleEl = $('panel-finale');
  if (finaleEl) {
    finaleEl.textContent = extra?.finale || '';
    finaleEl.hidden = !extra?.finale;
  }
  $('action').textContent = action;
  $('action').disabled = mode === 'failed' || (mode === 'ending' && performance.now() / 1000 < endingReadyAt);
  $('hud').hidden = true;
  $('jump-controls').hidden = true;
  $('feedback').textContent = '';
  if ($('toggle-pause')) $('toggle-pause').hidden = mode !== 'paused';
  if ($('btn-title')) $('btn-title').hidden = mode === 'title';
  if ($('action-title')) $('action-title').hidden = mode !== 'paused';
  syncFullscreenButtonsVisibility();
  pwaController?.onSceneChange();
  syncTitleLogo(mode);
  renderStageSelect();
  if (mode === 'title' || mode === 'ending' || mode === 'intro') {
    panelEl.style.backgroundImage = '';
    const activeTheme = extra?.theme ?? stage?.theme ?? null;
    const candidates = getPanelCandidates(mode, activeTheme);
    if (candidates.length === 0) {
      delete panelEl.dataset.hasArt;
    } else {
      const updateArtFlag = () => {
        if (scene === mode && (mode !== 'intro' || stage?.theme === activeTheme)) {
          panelEl.dataset.hasArt = String(Boolean(resolvePanelAsset(mode, activeTheme)));
        }
      };
      for (const entry of candidates) {
        preloadAsset(entry, updateArtFlag);
      }
      panelEl.dataset.hasArt = String(Boolean(resolvePanelAsset(mode, activeTheme)));
    }
  } else {
    const art = normalizeEntry(assets.panels?.[mode]);
    delete panelEl.dataset.hasArt;
    let panelBg = '';
    if (art) {
      try {
        panelBg = 'linear-gradient(90deg,#100e18f5,#15132342),url("' + new URL(art.src, import.meta.url).href + '")';
      } catch {
        panelBg = '';
      }
    }
    panelEl.style.backgroundImage = panelBg;
  }
}

function title() {
  run = undefined;
  paused = false;
  audio.setPaused(false);
  effects = [];
  vfx.clear();
  queued = false;
  shakePower = 0;
  camOffset = 0;
  $('header-status').textContent = ui.genre;
  const complete = progress.cleared.length === STAGES.length;
  const resumeLine = index > 0 ? '\n' + ui.resumeAt(index, STAGES[index].name) : '';
  const summary = progress.cleared.length ? '\n' + ui.progress(progress.cleared.length, STAGES.length) : '';
  const buttonText = index > 0 ? ui.resume : complete ? ui.replay : ui.start;
  panel('title', '', ui.title, TITLE_COPY.sub + resumeLine + summary, buttonText, {
    meta: TITLE_COPY.main,
  });
}

function intro() {
  paused = false;
  audio.setPaused(false);
  stage = STAGES[index];
  rememberCurrent(progress, index, STAGES.length);
  run = start(stage);
  vfx.clear();
  camOffset = 0;
  $('header-status').textContent = ui.loot(stage.loot);
  const stStory = getStageStory(stage.theme);
  const storyText = stStory?.story || stage.intro;
  const stageRole = stStory?.isOpening ? 'opening' : stStory?.isFinal ? 'final' : null;
  panel(
    'intro',
    ui.stage(index) + ' / ' + ui.tally(stage.actors.length, stage.totalHp),
    stage.name,
    storyText,
    ui.run,
    {
      meta: ui.loot(stage.loot),
      quote: stStory?.quote,
      controls: stStory?.controls,
      hint: stStory?.hint,
      stageRole,
      theme: stage.theme,
    },
  );
}

function play() {
  paused = false;
  audio.setPaused(false);
  stage = STAGES[index];
  run = start(stage);
  queued = false;
  effects = [];
  vfx.clear();
  combo = 0;
  comboCauseLabel = '';
  comboUntil = 0;
  lastDefeatAt = -10;
  shakePower = 0;
  shakeUntil = 0;
  camOffset = 0;
  prevRem = run.remaining;
  prevHp = run.remainingHp;
  firstCausalDefeatShown = false;
  retryAt = pressUntil = slowMoUntil = 0;
  $('jump').removeAttribute('data-press');
  $('jump').dataset.state = 'ready';
  $('jump-status').textContent = '';
  $('feedback').textContent = '';
  accumulation = 0;
  last = performance.now() / 1000;
  now = last;
  scene = 'play';
  $('panel').hidden = true;
  $('hud').hidden = false;
  $('jump-controls').hidden = false;
  if ($('toggle-pause')) {
    $('toggle-pause').hidden = false;
    $('toggle-pause').textContent = '⏸';
    $('toggle-pause').dataset.paused = 'false';
  }
  if ($('btn-title')) $('btn-title').hidden = false;
  syncFullscreenButtonsVisibility();
  pwaController?.onSceneChange();
  $('stage-index').textContent = ui.stage(index);
  $('stage-name').textContent = stage.name;
  $('header-status').textContent = ui.loot(stage.loot);

  // Brief non-blocking stage opening banner on first run of each stage (skipped on instant retry!)
  if (!introducedStages.has(index)) {
    introducedStages.add(index);
    effects.push({
      type: 'stageBanner',
      x: run.hero.x,
      y: 0,
      title: `${ui.stage(index)} · ${stage.name}`,
      sub: index === 0 || index === 7 ? ui.grimCatchphrase : ui.loot(stage.loot),
      at: now,
    });
  }

  audio.play('stage_start');
  audio.setMusicState({ progressPct: 0, dangerNear: false, remaining: run.remaining, closestGap: run.closestGap });
  audio.music(stage.bgm ?? stage.theme);
  syncHud();
}

function syncHud() {
  const remEl = $('remaining');
  const hpEl = $('remaining-hp');
  remEl.textContent = run.remaining + ' / ' + stage.actors.length;
  hpEl.textContent = `♥ ${run.remainingHp} / ${run.totalHp}`;
  if (prevRem >= 0 && run.remaining < prevRem) pulseHud(remEl);
  if (prevHp >= 0 && run.remainingHp < prevHp) pulseHud(hpEl);
  prevRem = run.remaining;
  prevHp = run.remainingHp;
  const countBox = remEl.parentElement;
  if (countBox) {
    countBox.dataset.urgency = run.remaining === 0 ? 'clear' : run.remaining === 1 ? 'last' : '';
  }
  $('progress').value = Math.min(100, Math.max(0, (run.hero.x / stage.goal) * 100));
}

function press() {
  audio.unlock();
  switch (scene) {
    case 'title':
      audio.play('ui_click');
      intro();
      break;
    case 'intro':
      play();
      break;
    case 'paused':
      audio.play('ui_click');
      setPaused(false);
      break;
    case 'failed':
      if (performance.now() / 1000 >= retryAt) play();
      break;
    case 'play':
      queued = true;
      break;
    case 'cleared':
      audio.play('ui_click');
      index++;
      stage = STAGES[index];
      rememberCurrent(progress, index, STAGES.length);
      intro();
      break;
    case 'ending':
      if (performance.now() / 1000 < endingReadyAt) return;
      audio.music(null);
      audio.play('ui_click');
      index = 0;
      stage = STAGES[index];
      rememberCurrent(progress, 0, STAGES.length);
      title();
      break;
  }
}

function finish() {
  audio.music(null);
  paused = false;
  audio.setPaused(false);
  queued = false;
  inputController?.reset();
  const defeatedCount = stage.actors.length - run.remaining;
  const result = ui.totalDefeated(defeatedCount, stage.actors.length);

  if (run.outcome === 'failed') {
    const kind = classifyCause(run.cause);
    const deathSfx = kind === 'squash'
      ? 'hero_squash'
      : kind === 'blast' || kind === 'fire'
        ? 'hero_blast'
        : kind === 'pit'
          ? 'hero_pit'
          : 'death';
    audio.play(deathSfx);
    triggerShake(3.8, 0.20);
    retryAt = performance.now() / 1000 + RETRY_DELAY;
    const summary = summarizeFailure(run);
    retryHighlightStage = index;
    retryHints = summary.retryHints ?? [];
    panel(
      'failed',
      ui.stage(index) + ' / ' + result,
      ui.failed,
      ui.formatDebrief(summary),
      ui.retryWait,
    );
    return;
  }

  retryHighlightStage = -1;
  retryHints = [];
  remember(progress, index, STAGES.length);
  if (index === STAGES.length - 1) {
    effects = [];
    vfx.clear();
    shakePower = 0;
    camOffset = 0;
    endingReadyAt = performance.now() / 1000 + ENDING_HOLD;
    audio.play('ending_fanfare');
    audio.music('ending', 920);
    panel(
      'ending',
      ENDING_STORY.eyebrow,
      ENDING_STORY.heading,
      ENDING_STORY.epilogue,
      ENDING_STORY.action,
      {
        quote: ENDING_STORY.quote,
        finale: ENDING_STORY.finale,
      },
    );
  } else {
    const stStory = getStageStory(stage.theme);
    const { collected, total } = countCollectedRelics(progress.cleared, STAGES);
    const clearStory =
      stage.theme === 'lava' && collected < total
        ? (stStory?.clearStoryPartial || stStory?.clearStory || '')
        : (stStory?.clearStory || '');
    const nextLabel = stStory?.nextAction || ui.next;
    audio.play('clear');
    panel(
      'cleared',
      ui.stage(index) + ' / ' + result,
      ui.clear,
      clearStory,
      nextLabel,
      {
        meta: `${ui.loot(stage.loot)}　｜　${ui.relicProgress(collected, total)}`,
      },
    );
  }
}

function telegraphSoundFor(style, motion, y = 0) {
  if (motion === 'drop') return 'warn_drop';
  if (motion === 'boomerang' || style === 'boomerang') return 'warn_boomerang';
  if (style === 'boulder' || style === 'barrel' || style === 'snowball') return 'warn_boulder';
  if (style === 'cannonball' || style === 'ironBall' || style === 'lavaBall' || style === 'skull') return 'warn_cannon';
  if (style === 'ghostSwarm') return 'warn_ghost';
  if (motion === 'horizontal' && y >= 46) return 'warn_arrow_high';
  return 'warn_arrow';
}

function trapWarnSoundFor(kind) {
  switch (kind) {
    case 'mimic': return 'warn_mimic';
    case 'snake':
    case 'chomp': return 'warn_snake';
    case 'hand': return 'warn_hand';
    case 'geyser': return 'warn_geyser';
    case 'flame': return 'warn_flame';
    case 'press': return 'warn_press';
    default: return 'warn_arrow';
  }
}

function defeatCauseSfx(cause) {
  const kind = classifyCause(cause);
  if (kind === 'squash' || kind === 'roll') return 'defeat_squash';
  if (kind === 'pit') return 'defeat_pit';
  if (kind === 'spin') return 'defeat_spin';
  if (kind === 'ice') return 'defeat_ice';
  if (kind === 'fire') return 'defeat_fire';
  return 'defeat';
}

function tick() {
  const pressed = queued;
  advance(run, pressed);
  if (pressed) {
    const jumped = run.events.some(event => event.type === 'jump' && event.actor === run.hero);
    if (jumped) {
      $('jump').dataset.press = 'jump';
      $('jump-status').textContent = ui.jump;
    } else if (run.jumpBuffered) {
      $('jump').dataset.press = 'buffered';
      $('jump-status').textContent = ui.buffered;
    } else {
      $('jump').dataset.press = 'air';
      $('jump-status').textContent = ui.airborne;
    }
    pressUntil = now + 0.22;
  }
  queued = false;

  let defeated = 0;
  let damaged = 0;
  let defeatLabel = '';
  let lastDefeatCause = '';
  let heroJumped = false;
  let furthestDeadJumpX = null;

  for (const event of run.events) {
    switch (event.type) {
      case 'damage': {
        const actor = event.actor;
        effects.push({ type: 'heartBreak', x: actor.x, y: actor.y, color: actor.color, label: event.label, at: now });
        vfx.emitDamage(actor, event.cause);
        damaged++;
        break;
      }
      case 'defeat': {
        const actor = event.actor;
        const showFirstCausal = stage.theme === 'tomb' && !firstCausalDefeatShown && Boolean(event.causalSource);
        effects.push({ type: 'heartBreak', x: actor.x, y: actor.y, color: actor.color, label: event.label, fatal: true, suppressLabel: showFirstCausal, at: now });
        effects.push({ type: 'defeat', x: actor.x, y: actor.y, color: actor.color, at: now });
        effects.push({ type: 'corpse', x: actor.x, y: actor.y, color: actor.color, actorId: actor.id, cause: event.cause, at: now });
        if (showFirstCausal) {
          firstCausalDefeatShown = true;
          effects.push({
            type: 'firstKillLink',
            x: actor.x,
            y: actor.y,
            heroX: run.hero.x,
            heroY: run.hero.y,
            trapX: event.trapX ?? actor.x,
            trapY: event.trapY ?? actor.y,
            causalSource: event.causalSource,
            label: event.label,
            at: now,
          });
        }
        vfx.emitDefeat(actor, event.cause);
        if (event.label) defeatLabel = event.label;
        if (event.cause) lastDefeatCause = event.cause;
        defeated++;
        break;
      }
      case 'lastOne': {
        effects.push({ type: 'lastOne', x: run.hero.x, y: run.hero.y, text: ui.lastOne(event.actor.name), at: now });
        audio.play('last_one');
        break;
      }
      case 'allDefeated': {
        const fk = event.finalKill;
        const subText = fk ? ui.finalKillSub(fk.label, fk.actorName, fk.chainType) : '';
        effects.push({
          type: 'allDefeated',
          x: run.hero.x,
          y: run.hero.y,
          killX: fk?.x ?? run.hero.x,
          killY: fk?.y ?? run.hero.y,
          text: ui.allDefeated,
          subText,
          frontUrgent: Boolean(run.frontDangerUrgent),
          at: now,
        });
        if (fk?.label) {
          combo = Math.max(1, combo);
          comboType = 'defeat';
          comboCauseLabel = fk.label;
          comboUntil = Math.max(comboUntil, now + 1.35);
        }
        audio.play('allDefeated');
        triggerShake(3.0, 0.18);
        // Safe micro slow-mo: NEVER slow down when front obstacle requires immediate dodge!
        if (!run.frontDangerUrgent) slowMoUntil = now + 0.11;
        break;
      }
      case 'death': {
        const actor = event.actor;
        effects.push({ type: 'death', x: actor.x, y: actor.y, color: actor.color, at: now });
        effects.push({ type: 'heroDeath', x: actor.x, y: actor.y, cause: event.cause, at: now });
        vfx.emitDefeat(actor, event.cause);
        break;
      }
      case 'jump': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#d0a1ff', at: now });
        vfx.emitJump(event.actor, stage.theme, false, false);
        if (event.actor === run.hero) {
          heroJumped = true;
          audio.play('jump');
        } else if (furthestDeadJumpX === null || event.actor.x < furthestDeadJumpX) {
          furthestDeadJumpX = event.actor.x;
        }
        break;
      }
      case 'land': {
        vfx.emitLand(event.actor, stage.theme);
        if (event.actor === run.hero) {
          effects.push({ type: 'landDust', x: run.hero.x, y: run.hero.y, at: now });
          audio.play('land');
        }
        break;
      }
      case 'spring': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#a87dff', at: now });
        vfx.emitJump(event.actor, stage.theme, true, false);
        if (event.actor === run.hero) audio.play('spring');
        break;
      }
      case 'geyser': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#9ee8ff', at: now });
        vfx.emitJump(event.actor, stage.theme, false, true);
        audio.play('geyser');
        break;
      }
      case 'switch': {
        effects.push({ type: 'curse', x: event.sw.x + event.sw.width / 2, y: event.sw.level ?? 0, color: '#ffe57a', at: now });
        vfx.emitSwitch(event.sw);
        audio.play('switch');
        break;
      }
      case 'domino': {
        effects.push({ type: 'defeat', x: event.domino.x, y: event.domino.level + 24, color: '#d6be9c', at: now });
        vfx.emitDomino(event.domino);
        audio.play('domino');
        triggerShake(2.2, 0.11);
        break;
      }
      case 'explosion': {
        const b = event.barrel;
        effects.push({
          type: 'explosion',
          x: b.x + b.width / 2,
          y: b.y + b.height / 2,
          radius: b.blastRadius ?? 78,
          at: now,
        });
        vfx.emitExplosion(b.x + b.width / 2, b.y + b.height / 2, b.blastRadius ?? 78, event.source === 'chainBarrel');
        audio.play(event.source === 'chainBarrel' ? 'chain_explosion' : 'explosion');
        triggerShake(event.source === 'chainBarrel' ? 4.2 : 3.2, 0.18);
        break;
      }
      case 'chain': {
        effects.push({
          type: 'chain',
          x: event.x,
          y: event.y,
          text: ui.chainLabel(event.chainType),
          at: now,
        });
        audio.play('chain_bonus');
        break;
      }
      case 'telegraph': {
        audio.play(telegraphSoundFor(event.style, event.motion, event.y));
        break;
      }
      case 'trapWarn': {
        audio.play(trapWarnSoundFor(event.kind));
        break;
      }
      case 'zoneEnter': {
        if (event.kind === 'conveyor') audio.play(event.dir > 0 ? 'zone_conveyor_fast' : 'zone_conveyor_slow');
        else if (event.kind === 'quicksand') audio.play('zone_quicksand');
        else if (event.kind === 'iceSlip') audio.play('zone_ice');
        else if (event.kind === 'wind') audio.play('zone_wind');
        break;
      }
      case 'ghost': {
        effects.push({ type: 'ghost', x: event.actor.x, y: event.actor.y, color: '#99f3ff', at: now });
        break;
      }
      case 'recover': {
        effects.push({ type: 'ghost', x: event.actor.x, y: event.actor.y, color: '#99f3ff', at: now });
        audio.play('recover');
        break;
      }
      case 'crack':
        audio.play('crack');
        break;
      case 'collapse':
        if (event.col) vfx.emitCollapse(event.col);
        audio.play('collapse');
        triggerShake(2.0, 0.12);
        break;
      case 'bounce':
        if (Math.abs(event.projectile.x - run.hero.x) < 440) audio.play('bounce');
        break;
      case 'shatter':
        effects.push({
          type: 'defeat',
          x: event.projectile.x + event.projectile.width / 2,
          y: event.projectile.y + event.projectile.height / 2,
          color: '#f7c588',
          at: now,
        });
        break;
    }
  }

  // Brief visual curse ripple linking Grim & simultaneously jumping dead!
  if (heroJumped && furthestDeadJumpX !== null) {
    effects.push({
      type: 'syncWave',
      fromX: run.hero.x,
      toX: furthestDeadJumpX,
      y: run.hero.y,
      at: now,
    });
  }

  if (defeated) {
    // Merge kills occurring within a single simultaneous / domino / snowball / barrel chain burst (<= 0.68s)
    const merging = now - lastDefeatAt <= 0.68 && comboType === 'defeat';
    combo = (merging ? combo : 0) + defeated;
    comboType = 'defeat';
    if (defeatLabel) comboCauseLabel = defeatLabel;
    lastDefeatAt = now;
    comboUntil = Math.max(comboUntil, now + 1.05);
    audio.play(combo >= 2 ? 'multi_defeat' : defeatCauseSfx(lastDefeatCause), combo - 1);
    triggerShake(combo >= 2 ? 3.2 : 2.1, 0.13);
    if (combo >= 2 && !run.frontDangerUrgent && now >= slowMoUntil) slowMoUntil = now + 0.09;
  } else if (damaged) {
    combo = (now < comboUntil && comboType === 'hit' ? combo : 0) + damaged;
    comboType = 'hit';
    comboCauseLabel = '';
    comboUntil = now + 0.65;
    audio.play('hurt', combo - 1);
    triggerShake(1.4, 0.08);
  }

  if (
    stage.hazards.some(
      t =>
        t.active !== undefined &&
        Math.abs((t.x ?? t.pivotX ?? 0) - run.hero.x) < 250 &&
        (run.tick + (t.phase ?? 0)) % (t.period ?? 240) === 0,
    )
  ) {
    audio.play('pulse');
  }

  // Update dynamic BGM intensity & dead pursuit / stage ambience
  const progressPct = Math.min(100, Math.max(0, (run.hero.x / stage.goal) * 100));
  audio.setMusicState({
    progressPct,
    dangerNear: run.dangerNear,
    remaining: run.remaining,
    closestGap: run.closestGap,
  });
  audio.stepPursuit({
    remaining: run.remaining,
    closestGap: run.closestGap,
    theme: stage.theme,
  });

  if (run.outcome !== 'running') finish();
}

function frame(ms) {
  now = ms / 1000;
  const delta = last ? Math.max(0, now - last) : 0;
  last = now;

  if (scene === 'play' && !paused && !document.hidden) {
    // Immediately cancel any micro slow-mo if a front hazard demands crisp dodge timing
    if (run?.frontDangerUrgent && now < slowMoUntil) slowMoUntil = 0;
    const timeScale = now < slowMoUntil ? 0.40 : 1;
    accumulation += (delta < 0.3 ? delta : 0) * timeScale;
    while (accumulation >= STEP && scene === 'play') {
      tick();
      accumulation -= STEP;
    }
    syncHud();
    if (now < comboUntil && combo > 0) {
      $('feedback').textContent = comboType === 'defeat'
        ? ui.multiDefeat(combo, comboCauseLabel)
        : ui.damageCombo(combo);
    } else {
      $('feedback').textContent = '';
    }
    $('jump').dataset.state = run.jumpBuffered ? 'buffered' : run.jumpReady ? 'ready' : 'air';

    // Subtle clamped velocity lookahead camera (strictly within [-9, +9] px so rear dead & front hazards stay visible)
    const zone = run.hero.zoneEffect;
    const targetCam =
      zone === 'iceSlip' || (zone === 'conveyor' && run.hero.zoneDir > 0) ? 9
      : zone === 'quicksand' || (zone === 'conveyor' && run.hero.zoneDir < 0) || zone === 'wind' ? -8
      : run.remaining === 0 ? 7
      : 0;
    camOffset += (targetCam - camOffset) * Math.min(1, delta * 5.5);
  }

  if (!paused && !document.hidden) {
    vfx.step(delta, stage, run, scene, VIEW.width, VIEW.height);
  }

  if (scene === 'play' && !paused && now >= pressUntil) {
    $('jump').removeAttribute('data-press');
    $('jump-status').textContent = run?.jumpBuffered ? ui.buffered : '';
  }

  if (scene === 'failed' && $('action').disabled && performance.now() / 1000 >= retryAt) {
    $('action').disabled = false;
    $('action').textContent = ui.retry;
  }

  if (scene === 'ending' && $('action').disabled && performance.now() / 1000 >= endingReadyAt) {
    $('action').disabled = false;
  }

  let shake = null;
  if (!paused && settings.shake && now < shakeUntil && shakePower > 0) {
    const decay = Math.max(0, (shakeUntil - now) / 0.18);
    const amp = shakePower * Math.min(1, decay);
    shake = {
      x: (Math.random() * 2 - 1) * amp,
      y: (Math.random() * 2 - 1) * amp * 0.75,
    };
  }

  if (!paused) {
    effects = effects.filter(
      e =>
        now - e.at <
        (e.type === 'allDefeated'
          ? 1.55
          : e.type === 'stageBanner'
            ? 1.15
            : e.type === 'lastOne'
              ? 1.05
              : e.type === 'heartBreak'
                ? (e.fatal ? 0.92 : 0.58)
                : e.type === 'chain'
                  ? 0.85
                  : e.type === 'corpse'
                    ? 0.85
                    : e.type === 'heroDeath'
                      ? 0.78
                      : e.type === 'curse' || e.type === 'landDust' || e.type === 'syncWave'
                        ? 0.28
                        : e.type === 'explosion'
                          ? 0.46
                          : 0.60),
    );
  }
  const activeRetryHints = retryHighlightStage === index ? retryHints : null;
  draw(ctx, stage, run, scene, now, effects, shake, activeRetryHints, vfx, camOffset);
  requestAnimationFrame(frame);
}

const FRAME_SIZE = { width: 1132, height: 600 };

function scheduleResizeBurst() {
  resize();
  setTimeout(resize, 90);
  setTimeout(resize, 260);
}

function resize() {
  const shell = $('viewport-shell');
  const scaleBox = $('stage-scale-box');
  const gameEl = $('game');
  const hintEl = $('orientation-hint');

  let availW = window.innerWidth || FRAME_SIZE.width;
  let availH = window.innerHeight || FRAME_SIZE.height;
  if (window.visualViewport && (window.visualViewport.scale || 1) <= 1.02) {
    availW = Math.min(availW, window.visualViewport.width);
    availH = Math.min(availH, window.visualViewport.height);
  }
  if (shell) {
    const cs = getComputedStyle(shell);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    availW = Math.max(1, availW - padX);
    availH = Math.max(1, availH - padY);
  }

  const scale = Math.min(availW / FRAME_SIZE.width, availH / FRAME_SIZE.height);
  const scaledW = FRAME_SIZE.width * scale;
  const scaledH = FRAME_SIZE.height * scale;

  if (scaleBox && gameEl) {
    scaleBox.style.width = `${scaledW}px`;
    scaleBox.style.height = `${scaledH}px`;
    gameEl.style.transform = `scale(${scale})`;
  }

  const topActions = $('title-top-actions');
  if (topActions) {
    const isExit = Boolean(getFullscreenElement());
    const maxBoost = isExit ? 1.65 : 1.85;
    const boost = Math.min(maxBoost, Math.max(1, 0.74 / Math.max(0.2, scale)));
    topActions.style.setProperty('--fs-btn-boost', boost.toFixed(3));
  }

  if (hintEl) {
    const bottomMargin = (availH - scaledH) * 0.5;
    const isPortrait = availH > availW;
    const mobilePwa = isMobilePwaMode();
    const showHint = isPortrait && (mobilePwa || (availW <= 1024 && bottomMargin >= 36));
    hintEl.hidden = !showHint;
    hintEl.dataset.pwaPortrait = String(mobilePwa && isPortrait);
    const hintTextEl = $('orientation-hint-text');
    if (hintTextEl) {
      hintTextEl.textContent = mobilePwa ? '端末を横向きにしてください' : '横画面でのプレイを推奨します';
    }
  }

  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const renderScale = Math.min(2.5, Math.max(Math.min(2, dpr), dpr * scale));
  const targetW = Math.round(VIEW.width * renderScale);
  const targetH = Math.round(VIEW.height * renderScale);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}

resize();
bindSettingsControls();
bindFullscreenControls();
pwaController = initPwa({
  getScene: () => scene,
  onEnvironmentChange: () => {
    syncFullscreenUi();
    resize();
  },
  onNotice: (msg, ms) => showFsNotice(msg, ms),
  onUiClick: () => {
    try {
      audio.unlock();
      audio.play('ui_click');
    } catch { /* ignore */ }
  },
});
syncJumpButtonArtwork();
preloadAsset(assets.panels?.title);
preloadAsset(assets.panels?.ending);
preloadAsset(assets.panels?.intro);
for (const entry of Object.values(assets.panels?.introByStage || {})) {
  preloadAsset(entry);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => {
  inputController?.reset();
  scheduleResizeBurst();
});
screen.orientation?.addEventListener?.('change', () => {
  inputController?.reset();
  scheduleResizeBurst();
});
window.visualViewport?.addEventListener('resize', resize);
window.visualViewport?.addEventListener('scroll', resize);
if (typeof ResizeObserver === 'function' && $('viewport-shell')) {
  const ro = new ResizeObserver(() => resize());
  ro.observe($('viewport-shell'));
}
document.addEventListener('visibilitychange', () => {
  last = 0;
  accumulation = 0;
  queued = false;
  if (document.hidden) {
    if (scene === 'play' && !paused) {
      setPaused(true);
    } else {
      audio.setPaused(true);
    }
  } else {
    if (!paused) {
      audio.setPaused(false);
      audio.unlock();
    }
    scheduleResizeBurst();
  }
});
window.addEventListener('pagehide', () => {
  if (scene === 'play' && !paused) setPaused(true);
  else audio.setPaused(true);
});
window.addEventListener('pageshow', () => {
  last = 0;
  accumulation = 0;
  if (!paused && !document.hidden) {
    audio.setPaused(false);
    audio.unlock();
  }
  scheduleResizeBurst();
});
const inputController = bindInput($('screen'), [$('action'), $('jump')], press, VIEW);
title();
requestAnimationFrame(frame);
