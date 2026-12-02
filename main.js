import { STAGES } from './stages.js?v=20261208-1';
import { advance, start, STEP, summarizeFailure } from './engine.js?v=20261208-1';
import { draw, VIEW } from './render.js?v=20261208-1';
import { ui } from './strings.js?v=20261208-1';
import { readProgress, remember, rememberCurrent, readSettings, saveSettings } from './progress.js?v=20261208-1';
import { Sound } from './sound.js?v=20261208-1';
import { bindInput } from './input.js?v=20261208-1';
import { assets } from './assets.js?v=20261208-1';

const $ = id => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d');
const audio = new Sound();
const progress = readProgress(STAGES.length);
const settings = readSettings();
audio.applySettings(settings);

let index = progress.current;
let stage = STAGES[index];
let scene = 'title';
let run;
let queued = false;
let accumulation = 0;
let last = 0;
let now = 0;
let effects = [];
let combo = 0;
let comboType = 'hit';
let comboCauseLabel = '';
let comboUntil = 0;
const RETRY_DELAY = 0.32;
let retryAt = 0;
let pressUntil = 0;
let slowMoUntil = 0;
let shakePower = 0;
let shakeUntil = 0;
let retryHighlightStage = -1;
let retryHints = [];

document.title = ui.title;

function triggerShake(power, duration = 0.14) {
  if (!settings.shake) return;
  if (power >= shakePower || now >= shakeUntil) {
    shakePower = Math.min(4.5, power);
    shakeUntil = now + duration;
  }
}

function bindSettingsControls() {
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
  if (scene !== 'title' || progress.highest === 0) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  wrap.innerHTML = '';
  for (let i = 0; i <= progress.highest; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-chip';
    btn.dataset.uiControl = 'true';
    btn.dataset.active = String(i === index);
    btn.dataset.cleared = String(progress.cleared.includes(i));
    btn.textContent = i === 7 ? 'FINAL' : `ST${i + 1}`;
    btn.title = STAGES[i].name;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      index = i;
      stage = STAGES[index];
      rememberCurrent(progress, index, STAGES.length);
      btn.blur();
      title();
    });
    wrap.appendChild(btn);
  }
}

function panel(mode, eyebrow, heading, story, action) {
  scene = mode;
  $('panel').hidden = false;
  $('panel').dataset.mode = mode;
  $('eyebrow').textContent = eyebrow;
  $('heading').textContent = heading;
  $('story').textContent = story;
  $('action').textContent = action;
  $('action').disabled = mode === 'failed';
  $('hud').hidden = true;
  $('jump-controls').hidden = true;
  $('feedback').textContent = '';
  renderStageSelect();
  const art = assets.panels[mode];
  $('panel').style.backgroundImage = art?.src
    ? 'linear-gradient(90deg,#100e18f5,#15132342),url("' + new URL(art.src, import.meta.url).href + '")'
    : '';
}

function title() {
  run = undefined;
  effects = [];
  queued = false;
  shakePower = 0;
  $('header-status').textContent = ui.genre;
  const complete = progress.cleared.length === STAGES.length;
  const resumeLine = index > 0 ? '\n' + ui.resumeAt(index, STAGES[index].name) : '';
  const summary = progress.cleared.length ? '\n' + ui.progress(progress.cleared.length, STAGES.length) : '';
  const buttonText = index > 0 ? ui.resume : complete ? ui.replay : ui.start;
  panel('title', '', ui.title, ui.hook + resumeLine + summary, buttonText);
  $('eyebrow').hidden = true;
}

function intro() {
  $('eyebrow').hidden = false;
  stage = STAGES[index];
  rememberCurrent(progress, index, STAGES.length);
  run = start(stage);
  $('header-status').textContent = ui.loot(stage.loot);
  const copy = index === 0 ? stage.intro + '\n' + ui.tip : stage.intro;
  panel('intro', ui.stage(index) + ' / ' + ui.tally(stage.actors.length, stage.totalHp), stage.name, copy, ui.run);
}

function play() {
  stage = STAGES[index];
  run = start(stage);
  queued = false;
  effects = [];
  combo = 0;
  comboCauseLabel = '';
  comboUntil = 0;
  shakePower = 0;
  shakeUntil = 0;
  retryAt = pressUntil = slowMoUntil = 0;
  $('jump').removeAttribute('data-press');
  $('jump').dataset.state = 'ready';
  $('jump-status').textContent = '';
  $('feedback').textContent = '';
  accumulation = 0;
  last = performance.now() / 1000;
  scene = 'play';
  $('panel').hidden = true;
  $('hud').hidden = false;
  $('jump-controls').hidden = false;
  $('stage-index').textContent = ui.stage(index);
  $('stage-name').textContent = stage.name;
  $('header-status').textContent = ui.loot(stage.loot);
  audio.setMusicState({ progressPct: 0, dangerNear: false, remaining: run.remaining, closestGap: run.closestGap });
  audio.music(stage.bgm ?? stage.theme);
  syncHud();
}

function syncHud() {
  $('remaining').textContent = run.remaining + ' / ' + stage.actors.length;
  $('remaining-hp').textContent = `♥ ${run.remainingHp} / ${run.totalHp}`;
  const countBox = $('remaining').parentElement;
  if (countBox) {
    countBox.dataset.urgency = run.remaining === 0 ? 'clear' : run.remaining === 1 ? 'last' : '';
  }
  $('progress').value = Math.min(100, Math.max(0, (run.hero.x / stage.goal) * 100));
}

function press() {
  audio.unlock();
  switch (scene) {
    case 'title':
      intro();
      break;
    case 'intro':
      play();
      break;
    case 'failed':
      if (performance.now() / 1000 >= retryAt) play();
      break;
    case 'play':
      queued = true;
      break;
    case 'cleared':
      index++;
      stage = STAGES[index];
      rememberCurrent(progress, index, STAGES.length);
      intro();
      break;
    case 'ending':
      index = 0;
      stage = STAGES[index];
      rememberCurrent(progress, 0, STAGES.length);
      title();
      break;
  }
}

function finish() {
  audio.music(null);
  queued = false;
  inputController?.reset();
  const defeatedCount = stage.actors.length - run.remaining;
  const result = ui.totalDefeated(defeatedCount, stage.actors.length);

  if (run.outcome === 'failed') {
    const c = run.cause;
    const deathSfx = (c === 'domino' || c === 'press' || c === 'hammer' || c === 'statue' || c === 'rock')
      ? 'hero_squash'
      : (c === 'explosion' || c === 'barrelBomb' || c === 'flame' || c === 'lavaWave')
        ? 'hero_blast'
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
  audio.play('clear');
  remember(progress, index, STAGES.length);
  if (index === STAGES.length - 1) {
    panel('ending', '全８ステージクリア', ui.ending, ui.epilogue, ui.back);
  } else {
    panel('cleared', ui.stage(index) + ' / ' + result, ui.clear, ui.loot(stage.loot), ui.next);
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

  for (const event of run.events) {
    switch (event.type) {
      case 'damage': {
        const actor = event.actor;
        effects.push({ type: 'heartBreak', x: actor.x, y: actor.y, color: actor.color, label: event.label, at: now });
        damaged++;
        break;
      }
      case 'defeat': {
        const actor = event.actor;
        effects.push({ type: 'heartBreak', x: actor.x, y: actor.y, color: actor.color, label: event.label, fatal: true, at: now });
        effects.push({ type: 'defeat', x: actor.x, y: actor.y, color: actor.color, at: now });
        effects.push({ type: 'corpse', x: actor.x, y: actor.y, color: actor.color, actorId: actor.id, cause: event.cause, at: now });
        if (event.label) defeatLabel = event.label;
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
          at: now,
        });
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
        break;
      }
      case 'jump': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#d0a1ff', at: now });
        if (event.actor === run.hero) audio.play('jump');
        break;
      }
      case 'land': {
        if (event.actor === run.hero) {
          effects.push({ type: 'landDust', x: run.hero.x, y: run.hero.y, at: now });
          audio.play('land');
        }
        break;
      }
      case 'spring': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#a87dff', at: now });
        if (event.actor === run.hero) audio.play('spring');
        break;
      }
      case 'geyser': {
        effects.push({ type: 'curse', x: event.actor.x, y: event.actor.y, color: '#9ee8ff', at: now });
        audio.play('geyser');
        break;
      }
      case 'switch': {
        effects.push({ type: 'curse', x: event.sw.x + event.sw.width / 2, y: event.sw.level ?? 0, color: '#ffe57a', at: now });
        audio.play('switch');
        break;
      }
      case 'domino': {
        effects.push({ type: 'defeat', x: event.domino.x, y: event.domino.level + 24, color: '#d6be9c', at: now });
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

  if (defeated) {
    // Only merge into "同時撃退" when kills occur within a true simultaneous / same-chain burst (<= 0.42s)
    const merging = now < comboUntil && comboType === 'defeat';
    combo = (merging ? combo : 0) + defeated;
    comboType = 'defeat';
    if (defeatLabel) comboCauseLabel = defeatLabel;
    comboUntil = now + 0.52;
    audio.play(combo >= 2 ? 'multi_defeat' : 'defeat', combo - 1);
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

  // Update dynamic BGM intensity & dead pursuit ambience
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

  if (scene === 'play' && !document.hidden) {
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
  }

  if (scene === 'play' && now >= pressUntil) {
    $('jump').removeAttribute('data-press');
    $('jump-status').textContent = run?.jumpBuffered ? ui.buffered : '';
  }

  if (scene === 'failed' && $('action').disabled && performance.now() / 1000 >= retryAt) {
    $('action').disabled = false;
    $('action').textContent = ui.retry;
  }

  let shake = null;
  if (settings.shake && now < shakeUntil && shakePower > 0) {
    const decay = Math.max(0, (shakeUntil - now) / 0.18);
    const amp = shakePower * Math.min(1, decay);
    shake = {
      x: (Math.random() * 2 - 1) * amp,
      y: (Math.random() * 2 - 1) * amp * 0.75,
    };
  }

  effects = effects.filter(
    e =>
      now - e.at <
      (e.type === 'allDefeated'
        ? 1.55
        : e.type === 'lastOne'
          ? 1.05
          : e.type === 'chain'
            ? 0.85
            : e.type === 'corpse'
              ? 0.85
              : e.type === 'heroDeath'
                ? 0.78
                : e.type === 'curse' || e.type === 'landDust'
                  ? 0.28
                  : e.type === 'explosion'
                    ? 0.46
                    : 0.60),
  );
  const activeRetryHints = retryHighlightStage === index ? retryHints : null;
  draw(ctx, stage, run, scene, now, effects, shake, activeRetryHints);
  requestAnimationFrame(frame);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resize();
bindSettingsControls();
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  last = 0;
  accumulation = 0;
  queued = false;
});
const inputController = bindInput($('screen'), [$('action'), $('jump')], press);
title();
requestAnimationFrame(frame);
