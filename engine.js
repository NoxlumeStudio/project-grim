import { BODY, PHYSICS, SPAWN } from './stages.js?v=20261201-2';

export const STEP = 1 / PHYSICS.hz;
const HALF = BODY.width / 2;

export function trapAt(trap, tick) {
  if (trap.active !== undefined && (tick + trap.phase) % trap.period >= trap.active) return null;
  if (trap.kind !== 'blade') return trap;
  const bob = (1 + Math.sin((tick + trap.phase) / trap.period * Math.PI * 2)) * 5;
  return { ...trap, y:trap.y + bob, top:trap.top + bob };
}

function actor(info, x) {
  return {...info, x,y:0,prevX:x,prevY:0,vy:0,grounded:true,alive:true,landed:-100};
}

export function start(stage) {
  const hero = actor({id:'grim', name:'グリム・バックリー', color:'#e6b36e', look:'grim'}, SPAWN);
  const actors = [hero, ...stage.actors.map(info => actor(info, SPAWN - info.gap))];
  return { stage, hero, actors, tick:0, remaining:stage.actors.length, outcome:'running', events:[] };
}

export function groundAt(stage, x) {
  return stage.land.find(part => x >= part.x && x < part.end);
}

function axisWindow(a, b, min, max) {
  const delta = b - a;
  if (!delta) return a > min && a < max ? [-Infinity, Infinity] : null;
  const enter = (min - a) / delta;
  const exit = (max - a) / delta;
  return delta > 0 ? [enter, exit] : [exit, enter];
}

function intersects(body, before, after) {
  const x = axisWindow(body.prevX, body.x, after.x - HALF, after.x + after.width + HALF);
  if (!x) return false;
  const verticalShift = after.y - before.y;
  const y = axisWindow(body.prevY, body.y - verticalShift, before.y - BODY.height, before.top);
  return y && Math.max(0, x[0], y[0]) < Math.min(1, x[1], y[1]);
}

function defeat(run, body, cause, hazard) {
  body.alive = false;
  run.events.push({type:body === run.hero ? 'death' : 'defeat', actor:body, cause});
  if (body === run.hero) {
    run.cause = cause;
    run.impact = {x:body.x,y:body.y,hazard};
    run.outcome = 'failed';
  } else {
    run.remaining--;
  }
}

export function advance(run, pressed = false) {
  if (run.outcome !== 'running') return;
  run.events = [];
  const { actors, stage, hero, tick } = run;
  const trapSamples = stage.hazards.filter(t => t.x <= hero.x + HALF + stage.speed * STEP &&
    t.x + t.width >= hero.x - (stage.actors.at(-1)?.gap ?? 0) - HALF)
    .map(t => [trapAt(t,tick),trapAt(t,tick+1)]);
  for (const body of actors) {
    if (!body.alive) continue;
    const wasGrounded = body.grounded;
    body.prevX = body.x;
    body.prevY = body.y;
    if (pressed && body.grounded) {
      body.grounded = false;
      body.vy = PHYSICS.impulse;
      run.events.push({type:'jump',actor:body});
    }
    body.x = SPAWN + stage.speed * (tick + 1) * STEP - (body.gap ?? 0);
    const ground = groundAt(stage, body.x);
    const nextY = body.y + (body.vy - PHYSICS.gravity * STEP / 2) * STEP;
    body.vy -= PHYSICS.gravity * STEP;
    body.grounded = false;
    body.y = nextY;
    if (ground && body.vy <= 0 && nextY <= ground.level && body.prevY >= ground.level) {
      body.y = ground.level;
      body.fallPit = undefined;
      body.vy = 0;
      body.grounded = true;
      if (!wasGrounded) {
        body.landed = tick;
        run.events.push({type:'land',actor:body});
      }
    }
    const trap = trapSamples.find(([before, after]) => after && intersects(body, before ?? after, after));
    if (!ground && !body.fallPit) body.fallPit = stage.pits.find(pit=>body.x>=pit.x && body.x<pit.end);
    if (trap) defeat(run, body, trap[1].kind, trap[1]);
    else if (body.y < PHYSICS.fallLimit) defeat(run, body, 'pit', body.fallPit);
  }
  run.tick++;
  if (run.outcome === 'running' && hero.x >= stage.goal - 1e-8) {
    run.outcome = run.remaining ? 'failed' : 'cleared';
    if (run.remaining) run.cause = 'remaining';
  }
}
