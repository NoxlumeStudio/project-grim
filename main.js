import { STAGES } from './stages.js?v=20261201-2';
import { advance, start, STEP } from './engine.js?v=20261201-2';
import { draw, VIEW } from './render.js?v=20261201-2';
import { ui } from './strings.js?v=20261201-2';
import { readProgress, remember } from './progress.js?v=20261201-2';
import { Sound } from './sound.js?v=20261201-2';
import { bindInput } from './input.js?v=20261201-2';
import { assets } from './assets.js?v=20261201-2';

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d');
const audio = new Sound();
const progress = readProgress(STAGES.length);
let index = progress.next;
let stage = STAGES[index];
let scene = 'title';
let run, queued = false, accumulation = 0, last = 0, now = 0;
let effects = [], combo = 0, comboUntil = 0;
const RETRY_DELAY = .40;
let retryAt = 0, pressUntil = 0, landedUntil = 0;

document.title = ui.title;

function panel(mode, eyebrow, heading, story, action) {
  scene = mode;
  $('panel').hidden = false;
  $('panel').dataset.mode = mode;
  $('eyebrow').textContent = eyebrow;
  $('heading').textContent = heading;
  $('story').textContent = story;
  $('action').textContent = action;
  $('action').disabled = mode==='failed';
  $('hud').hidden = true;
  $('jump-controls').hidden = true;
  $('feedback').textContent = '';
  const art = assets.panels[mode];
  $('panel').style.backgroundImage = art?.src ? 'linear-gradient(90deg,#100e18f5,#15132342),url("' + new URL(art.src,import.meta.url).href + '")' : '';
}

function title() {
  run = undefined;
  effects = [];
  $('header-status').textContent = ui.genre;
  const complete = progress.cleared.length===STAGES.length;
  const info = progress.next ? '\n'+ui.resumeAt(progress.next,STAGES[progress.next].name) : '';
  const summary = progress.cleared.length ? '\n'+ui.progress(progress.cleared.length,STAGES.length) : '';
  panel('title','',ui.title,ui.hook+info+summary,complete?ui.replay:progress.next?ui.resume:ui.start);
  $('eyebrow').hidden = true;
}

function intro() {
  $('eyebrow').hidden = false;
  run = start(stage);
  $('header-status').textContent = ui.loot(stage.loot);
  const copy = index === 0 ? stage.intro + '\n' + ui.tip : stage.intro;
  panel('intro',ui.stage(index) + ' / ' + ui.tally(stage.actors.length),stage.name,copy,ui.run);
}

function play() {
  run = start(stage);
  queued = false;
  effects = [];
  combo = 0;
  comboUntil = 0;
  retryAt = pressUntil = landedUntil = 0;
  $('jump').removeAttribute('data-press');
  $('jump-status').textContent='';
  $('feedback').textContent='';
  accumulation = 0;
  last = performance.now()/1000;
  scene = 'play';
  $('panel').hidden = true;
  $('hud').hidden = false;
  $('jump-controls').hidden = false;
  $('stage-index').textContent = ui.stage(index);
  $('stage-name').textContent = stage.name;
  $('header-status').textContent = ui.loot(stage.loot);
  audio.music(stage.bgm ?? stage.theme);
  syncHud();
}

function syncHud() {
  $('remaining').textContent = run.remaining + ' / ' + stage.actors.length;
  $('progress').value = run.hero.x/stage.goal*100;
}

function press() {
  audio.unlock();
  switch(scene) {
    case 'title': intro(); break;
    case 'intro': play(); break;
    case 'failed': if(performance.now()/1000>=retryAt) play(); break;
    case 'play': queued = true; break;
    case 'cleared':
      index++;
      stage = STAGES[index];
      intro();
      break;
    case 'ending':
      index = 0;
      stage = STAGES[index];
      title();
      break;
  }
}

function finish() {
  audio.music(null);
  const result = ui.defeated(stage.actors.length-run.remaining);
  if (run.outcome === 'failed') {
    audio.play('death');
    retryAt=performance.now()/1000+RETRY_DELAY;
    panel('failed',ui.stage(index) + ' / ' + result,ui.failed,ui.reasons[run.cause],ui.retry);
    return;
  }
  audio.play('clear');
  remember(progress,index,STAGES.length);
  if (index === STAGES.length-1) {
    panel('ending','全８ステージクリア',ui.ending,ui.epilogue,ui.back);
  } else {
    panel('cleared',ui.stage(index) + ' / ' + result,ui.clear,ui.loot(stage.loot),ui.next);
  }
}

function tick() {
  const pressed=queued;
  advance(run,pressed);
  if(pressed) {
    const jumped=run.events.some(event=>event.type==='jump' && event.actor===run.hero);
    $('jump').dataset.press=jumped?'jump':'air';
    $('jump-status').textContent=jumped?ui.jump:ui.airborne;
    pressUntil=now+.24;
  }
  queued = false;
  let defeated = 0;
  for (const event of run.events) {
    if (event.type === 'defeat' || event.type === 'death') {
      const actor=event.actor;
      effects.push({type:event.type,x:actor.x,y:actor.y,color:actor.color,at:now});
      if(event.type === 'defeat') defeated++;
    } else {
      if(event.type==='jump') {
        effects.push({type:'curse',x:event.actor.x,y:event.actor.y,color:'#d0a1ff',at:now});
      }
      if(event.actor===run.hero) {
        if(event.type==='land') landedUntil=now+.24;
        audio.play(event.type);
      }
    }
  }
  if(defeated) {
    combo = (now < comboUntil ? combo : 0) + defeated;
    comboUntil = now+.75;
    audio.play('defeat');
  }
  if(stage.hazards.some(t => t.active!==undefined && Math.abs(t.x-run.hero.x)<230 && (run.tick+t.phase)%t.period===0)) audio.play('pulse');
  if(run.outcome!=='running') finish();
}

function frame(ms) {
  now=ms/1000;
  const delta=last?Math.max(0,now-last):0;
  last=now;
  if (scene==='play' && !document.hidden) {
    accumulation += delta < .3 ? delta : 0;
    while (accumulation>=STEP && scene==='play') {
      tick();
      accumulation-=STEP;
    }
    syncHud();
    $('feedback').textContent = combo>1 && now<comboUntil ? ui.defeated(combo) : '';
  }
  if(scene==='play' && now>=pressUntil) {
    $('jump').removeAttribute('data-press');
    $('jump-status').textContent=now<landedUntil ? ui.landed : '';
  }
  if(scene==='failed' && now>=retryAt) $('action').disabled=false;
  effects=effects.filter(e=>now-e.at<(e.type==='curse'?.24:.55));
  draw(ctx,stage,run,scene,now,effects);
  requestAnimationFrame(frame);
}

function resize() {
  const dpr=Math.min(2,window.devicePixelRatio || 1);
  canvas.width=VIEW.width*dpr;
  canvas.height=VIEW.height*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}

resize();
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
  last=0;
  accumulation=0;
  queued=false;
});
bindInput($('screen'),[$('action'),$('jump')],press);
title();
requestAnimationFrame(frame);
