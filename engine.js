import { BODY, PHYSICS, SPAWN } from './stages.js?v=20261202-4';

export const STEP = 1 / PHYSICS.hz;
const HALF = BODY.width / 2;

export const TRAP_LABELS = {
  spike: '地面のトゲ',
  roof: '頭上のトゲ',
  blade: '回転刃',
  low: '低い障害物',
  wall: '段差',
  pulse: '飛び出す槍',
  pit: '落とし穴',
  deck: '崩れた甲板',
  lava: '溶岩の裂け目',
  collapse: '崩れる床',
  press: '石柱プレス',
  pendulum: '振り子罠',
  chomp: '食虫植物',
  flame: '噴き上がる火柱',
  arrow: '壁面の矢',
  poisonArrow: '毒矢',
  spear: '飛来する槍',
  axe: '飛来する斧',
  cannonball: '砲弾',
  fireball: '火の玉',
  boulder: '転がる大岩',
  ironBall: '鉄球',
  barrel: '転がる樽',
  snowball: '転がる雪玉',
  skull: '転がる骸骨',
  lavaBall: '溶岩弾',
  rock: '落石',
  icicle: '氷柱',
  arrowRain: '矢の雨',
  statue: '落下する石像',
  ember: '落下する炎',
};

export function trapLabel(trap) {
  if (!trap) return '罠';
  if (trap.label) return trap.label;
  if (trap.kind === 'pendulum') return trap.style === 'rigging' ? '振り子船具' : '振り子斧';
  return TRAP_LABELS[trap.style || trap.kind] || '罠';
}

export function trapState(trap, tick) {
  const period = trap.period ?? 240;
  const phase = trap.phase ?? 0;
  const cycleTick = ((tick + phase) % period + period) % period;
  const cycleIndex = Math.floor((tick + phase) / period);

  switch (trap.kind) {
    case 'press': {
      const warn = trap.warnTicks ?? 36;
      const slam = trap.slamTicks ?? 14;
      const hold = trap.holdTicks ?? 34;
      const rise = trap.riseTicks ?? 36;
      const restY = trap.restY ?? 118;
      const slamY = trap.slamY ?? 0;
      const ceilTop = trap.ceilTop ?? 146;
      let curY = restY;
      let warning = false;
      let slamming = false;
      if (cycleTick < slam) {
        const t = cycleTick / slam;
        curY = restY + (slamY - restY) * (t * t);
        slamming = true;
      } else if (cycleTick < slam + hold) {
        curY = slamY;
        slamming = true;
      } else if (cycleTick < slam + hold + rise) {
        const t = (cycleTick - slam - hold) / rise;
        curY = slamY + (restY - slamY) * t;
      } else if (cycleTick >= period - warn) {
        warning = true;
      }
      const activeBox = curY < restY - 1 || restY < 118
        ? { ...trap, y: curY, top: ceilTop, cycleIndex, warning, slamming }
        : null;
      return { active: activeBox, warning, progress: warning ? (cycleTick - (period - warn)) / warn : 0, curY, ceilTop };
    }

    case 'pendulum': {
      const angle = Math.sin(((tick + phase) / period) * Math.PI * 2) * (trap.maxAngle ?? 0.92);
      const cx = trap.pivotX + Math.sin(angle) * trap.length;
      const cy = trap.pivotY - Math.cos(angle) * trap.length;
      const hw = (trap.headW ?? 30) / 2;
      const hh = (trap.headH ?? 24) / 2;
      const halfCycle = Math.floor((tick + phase) / Math.max(1, period / 2));
      const box = {
        ...trap,
        x: cx - hw,
        width: trap.headW ?? 30,
        y: cy - hh,
        top: cy + hh,
        cx,
        cy,
        angle,
        cycleIndex: halfCycle,
      };
      return { active: box, warning: false, progress: 0, angle, cx, cy };
    }

    case 'chomp': {
      const activeDur = trap.active ?? 54;
      const warn = trap.warnTicks ?? 38;
      const isActive = cycleTick < activeDur;
      const warning = !isActive && cycleTick >= period - warn;
      let ext = 0;
      if (isActive) {
        if (cycleTick < 8) ext = cycleTick / 8;
        else if (cycleTick > activeDur - 8) ext = Math.max(0, (activeDur - cycleTick) / 8);
        else ext = 1;
      }
      const closedH = trap.closedH ?? 12;
      const openH = trap.openH ?? 54;
      const h = closedH + (openH - closedH) * ext;
      const box = isActive
        ? { ...trap, y: trap.baseY ?? trap.y ?? 0, top: (trap.baseY ?? trap.y ?? 0) + h, ext, cycleIndex }
        : null;
      return { active: box, warning, progress: warning ? (cycleTick - (period - warn)) / warn : 0, ext, h };
    }

    case 'flame': {
      const activeDur = trap.active ?? 56;
      const warn = trap.warnTicks ?? 42;
      const isActive = cycleTick < activeDur;
      const warning = !isActive && cycleTick >= period - warn;
      let ext = 0;
      if (isActive) {
        if (cycleTick < 9) ext = cycleTick / 9;
        else if (cycleTick > activeDur - 9) ext = Math.max(0, (activeDur - cycleTick) / 9);
        else ext = 1;
      }
      const maxH = trap.maxH ?? 116;
      const baseY = trap.baseY ?? trap.y ?? 0;
      const h = maxH * ext;
      const box = isActive && h > 8
        ? { ...trap, y: baseY, top: baseY + h, ext, cycleIndex }
        : null;
      return { active: box, warning, progress: warning ? (cycleTick - (period - warn)) / warn : 0, ext, h };
    }

    case 'blade': {
      const warn = trap.warnTicks ?? 54;
      const isGated = trap.active !== undefined;
      const isActive = !isGated || cycleTick < trap.active;
      const warning = isGated && !isActive && cycleTick >= period - warn;
      const movePeriod = trap.movePeriod ?? trap.period ?? 168;
      const movePhase = trap.movePhase ?? trap.phase ?? 39;
      const theta = ((tick + movePhase) / movePeriod) * Math.PI * 2;
      const dx = (trap.moveX ?? 0) * Math.sin(theta);
      const dy = trap.moveY !== undefined
        ? trap.moveY * (0.5 - 0.5 * Math.cos(theta))
        : (1 + Math.sin(theta)) * 5;
      const moved = {
        ...trap,
        x: trap.x + dx,
        y: trap.y + dy,
        top: trap.top + dy,
        cycleIndex: isGated ? cycleIndex : Math.floor((tick + movePhase) / movePeriod),
      };
      return { active: isActive ? moved : null, warning, progress: warning ? (cycleTick - (period - warn)) / warn : 0, moved };
    }

    default: {
      const warn = trap.warnTicks ?? 54;
      const isGated = trap.active !== undefined;
      const isActive = !isGated || cycleTick < trap.active;
      const warning = isGated && !isActive && cycleTick >= period - warn;
      const box = isActive ? { ...trap, cycleIndex: isGated ? cycleIndex : 0 } : null;
      return { active: box, warning, progress: warning ? (cycleTick - (period - warn)) / warn : 0 };
    }
  }
}

export function trapAt(trap, tick) {
  return trapState(trap, tick).active;
}

export function spawnerTelegraph(spawner, tick) {
  const warn = spawner.telegraphTicks ?? 48;
  for (const ft of spawner.fireTicks) {
    if (tick >= ft - warn && tick < ft) {
      return { active: true, progress: (tick - (ft - warn)) / warn, fireTick: ft };
    }
  }
  return null;
}

function createActor(info, x, uid, isHero = false) {
  const maxHp = isHero ? 1 : (info.hp ?? 1);
  return {
    ...info,
    uid,
    isHero,
    maxHp,
    hp: maxHp,
    x,
    y: 0,
    prevX: x,
    prevY: 0,
    vy: 0,
    grounded: true,
    alive: true,
    landed: -100,
    hurtUntilTick: -100,
    recovering: false,
    recoveryStartTick: -100,
    ghostUntilTick: -100,
    lastSpringTick: -100,
    hitKeys: new Set(),
    passedKeys: new Set(),
    passedTraps: [],
  };
}

export function start(stage) {
  const hero = createActor(
    { id: 'grim', name: 'グリム・バックリー', color: '#e6b36e', look: 'grim' },
    SPAWN,
    'grim',
    true,
  );
  const dead = stage.actors.map((info, idx) =>
    createActor(info, SPAWN - info.gap, `${info.id}#${idx}`, false),
  );
  const actors = [hero, ...dead];
  const collapsibles = (stage.collapsibles ?? []).map(c => ({
    ...c,
    state: 'intact',
    triggerTick: -1,
    collapseTick: -1,
  }));
  const totalHp = dead.reduce((sum, a) => sum + a.maxHp, 0);
  return {
    stage,
    hero,
    actors,
    dead,
    collapsibles,
    projectiles: [],
    springFlash: new Map(),
    tick: 0,
    remaining: dead.length,
    remainingHp: totalHp,
    totalHp,
    outcome: 'running',
    cause: undefined,
    impact: undefined,
    events: [],
    log: {
      hits: [],
      jumps: 0,
    },
  };
}

export function groundAt(stage, x, run = null) {
  const solid = stage.land.find(part => x >= part.x && x < part.end);
  if (solid) return solid;
  if (run?.collapsibles?.length) {
    const col = run.collapsibles.find(c => c.state !== 'collapsed' && x >= c.x && x < c.end);
    if (col) return col;
  } else if (stage.collapsibles?.length) {
    const col = stage.collapsibles.find(c => x >= c.x && x < c.end);
    if (col) return col;
  }
  return undefined;
}

function axisWindow(a, b, min, max) {
  const delta = b - a;
  if (!delta) return a > min && a < max ? [-Infinity, Infinity] : null;
  const enter = (min - a) / delta;
  const exit = (max - a) / delta;
  return delta > 0 ? [enter, exit] : [exit, enter];
}

function intersects2D(body, before, after) {
  const relX0 = body.prevX - before.x;
  const relX1 = body.x - after.x;
  const xWin = axisWindow(relX0, relX1, -HALF, after.width + HALF);
  if (!xWin) return false;

  const relY0 = body.prevY - before.y;
  const relY1 = body.y - after.y;
  const height = after.top - after.y;
  const yWin = axisWindow(relY0, relY1, -BODY.height, height);
  if (!yWin) return false;

  const enter = Math.max(0, xWin[0], yWin[0]);
  const exit = Math.min(1, xWin[1], yWin[1]);
  return enter < exit;
}

function recordHit(run, body, cause, hazard, defeated) {
  run.log.hits.push({
    tick: run.tick,
    x: body.x,
    pct: Math.min(100, Math.max(0, Math.round((body.x / run.stage.goal) * 100))),
    actorUid: body.uid,
    actorName: body.name,
    cause,
    label: trapLabel(hazard),
    remainingHp: body.hp,
    defeated,
  });
}

function damageActor(run, body, cause, hazard, damageKey) {
  if (!body.alive) return false;
  if (body.isHero) {
    body.alive = false;
    run.cause = cause;
    run.impact = {
      x: body.x,
      y: body.y,
      hazard: hazard ? { ...hazard } : undefined,
      label: trapLabel(hazard),
    };
    run.outcome = 'failed';
    run.events.push({ type: 'death', actor: body, cause, hazard });
    return true;
  }

  if (damageKey && body.hitKeys.has(damageKey)) return false;
  if (damageKey) body.hitKeys.add(damageKey);

  body.hp = Math.max(0, body.hp - 1);
  run.remainingHp = Math.max(0, run.remainingHp - 1);
  body.hurtUntilTick = run.tick + 24;

  if (body.hp <= 0) {
    body.alive = false;
    run.remaining--;
    recordHit(run, body, cause, hazard, true);
    run.events.push({ type: 'defeat', actor: body, cause, hazard, remainingHp: 0 });
  } else {
    recordHit(run, body, cause, hazard, false);
    run.events.push({ type: 'damage', actor: body, cause, hazard, remainingHp: body.hp });
  }
  return true;
}

function recordPassedTrap(run, body, key, kind, label) {
  if (body.isHero || !body.alive || body.passedKeys.has(key)) return;
  body.passedKeys.add(key);
  body.passedTraps.push({
    tick: run.tick,
    x: body.x,
    pct: Math.min(100, Math.max(0, Math.round((body.x / run.stage.goal) * 100))),
    kind,
    label,
  });
  if (body.passedTraps.length > 5) body.passedTraps.shift();
}

function stepSpawnersAndProjectiles(run) {
  const { stage, tick, hero } = run;
  const spawners = stage.spawners ?? [];

  for (const sp of spawners) {
    for (let i = 0; i < sp.fireTicks.length; i++) {
      if (sp.fireTicks[i] === tick) {
        const proj = {
          uid: `${sp.id}:${i}`,
          spawnerId: sp.id,
          motion: sp.motion,
          style: sp.style,
          kind: sp.style,
          label: sp.label || TRAP_LABELS[sp.style] || '飛来物',
          x: sp.originX,
          prevX: sp.originX,
          y: sp.y,
          prevY: sp.y,
          width: sp.width,
          height: sp.height,
          top: sp.y + sp.height,
          vx: sp.vx ?? 0,
          vy: sp.vy ?? 0,
          gravity: sp.gravity ?? 0,
          restitution: sp.restitution ?? 0,
          maxBounces: sp.maxBounces ?? 0,
          bounces: 0,
          pierce: sp.pierce ?? false,
          age: 0,
          ttlTicks: sp.ttlTicks ?? 360,
          angle: 0,
          active: true,
          shatterNext: false,
        };
        run.projectiles.push(proj);
        run.events.push({ type: 'spawn', projectile: proj });
      }
    }
  }

  for (const p of run.projectiles) {
    if (!p.active) continue;
    if (p.shatterNext) {
      p.active = false;
      run.events.push({ type: 'shatter', projectile: p });
      continue;
    }
    p.prevX = p.x;
    p.prevY = p.y;
    p.prevTop = p.y + p.height;

    p.x += p.vx * STEP;

    if (p.motion === 'roller') {
      const cx = p.x + p.width / 2;
      const ground = groundAt(stage, cx, run);
      if (ground && p.y <= ground.level + 4 && p.prevY >= ground.level - 4 && p.vy <= 0) {
        p.y = ground.level;
        p.vy = 0;
      } else {
        const g = p.gravity || PHYSICS.gravity;
        p.vy -= g * STEP;
        p.y += p.vy * STEP;
        if (ground && p.vy <= 0 && p.y <= ground.level && p.prevY >= ground.level - 4) {
          p.y = ground.level;
          p.vy = 0;
        }
      }
      p.angle += (p.vx * STEP) / Math.max(8, p.height / 2);
      if (p.y < PHYSICS.fallLimit - 60) p.active = false;
    } else if (p.motion === 'bounce') {
      p.vy -= p.gravity * STEP;
      p.y += p.vy * STEP;
      p.angle += (p.vx * STEP) / Math.max(8, p.height / 2);
      const cx = p.x + p.width / 2;
      const ground = groundAt(stage, cx, run);
      if (ground && p.vy < 0 && p.y <= ground.level && p.prevY >= ground.level - 10) {
        if (p.bounces < p.maxBounces && p.restitution > 0) {
          p.y = ground.level;
          p.vy = Math.abs(p.vy) * p.restitution;
          p.bounces++;
          run.events.push({ type: 'bounce', projectile: p });
        } else {
          p.y = ground.level;
          p.shatterNext = true;
        }
      }
      if (p.y < PHYSICS.fallLimit - 60) p.active = false;
    } else if (p.motion === 'drop') {
      p.vy -= p.gravity * STEP;
      p.y += p.vy * STEP;
      const cx = p.x + p.width / 2;
      const ground = groundAt(stage, cx, run);
      if (ground && p.y <= ground.level) {
        p.y = ground.level;
        p.shatterNext = true;
      } else if (p.y < PHYSICS.fallLimit - 60) {
        p.active = false;
      }
    } else {
      // horizontal
      p.y += p.vy * STEP;
    }

    p.top = p.y + p.height;
    p.age++;
    if (p.age >= p.ttlTicks || p.x + p.width < hero.x - 620) {
      p.active = false;
    }
  }

  if (run.projectiles.length > 48) {
    run.projectiles = run.projectiles.filter(p => p.active);
  }
}

export function advance(run, pressed = false) {
  if (run.outcome !== 'running') return;
  run.events = [];
  const { actors, stage, hero, tick } = run;

  if (pressed) run.log.jumps++;

  // 1. Update collapsing floors
  for (const col of run.collapsibles) {
    if (col.state === 'cracking' && tick >= col.collapseTick) {
      col.state = 'collapsed';
      run.events.push({ type: 'collapse', hazard: col });
    }
  }

  // 2. Update dynamic spawners & projectiles
  stepSpawnersAndProjectiles(run);

  // 3. Pre-sample nearby static/periodic hazards
  const maxGap = stage.actors.length ? Math.max(...stage.actors.map(a => a.gap)) : 0;
  const minX = hero.x - maxGap - 180;
  const maxX = hero.x + 180 + stage.speed * STEP;
  const trapSamples = [];
  for (const t of stage.hazards) {
    const reachX = t.kind === 'pendulum'
      ? [t.pivotX - t.length - 40, t.pivotX + t.length + 40]
      : [t.x - (t.moveX ?? 0) - 20, t.x + t.width + (t.moveX ?? 0) + 20];
    if (reachX[0] > maxX || reachX[1] < minX) continue;
    trapSamples.push([t, trapAt(t, tick), trapAt(t, tick + 1)]);
  }

  const springs = stage.springs ?? [];

  // 4. Advance actors (Grim first, then front-to-back dead)
  for (const body of actors) {
    if (!body.alive) continue;
    const wasGrounded = body.grounded;
    body.prevX = body.x;
    body.prevY = body.y;

    // Ghostly recovery from pit for surviving multi-HP dead
    if (body.recovering) {
      body.x = SPAWN + stage.speed * (tick + 1) * STEP - (body.gap ?? 0);
      const ground = groundAt(stage, body.x, run);
      const targetY = ground ? ground.level : 0;
      body.y += (targetY + 14 - body.y) * 0.18;
      body.vy = 0;
      body.grounded = false;
      if (ground && tick - body.recoveryStartTick >= 22) {
        body.y = ground.level;
        body.vy = 0;
        body.grounded = true;
        body.recovering = false;
        body.ghostUntilTick = tick + 16;
        body.landed = tick;
        body.fallPit = undefined;
        run.events.push({ type: 'recover', actor: body });
      }
      continue;
    }

    if (pressed && body.grounded) {
      body.grounded = false;
      body.vy = PHYSICS.impulse;
      run.events.push({ type: 'jump', actor: body });
    }

    body.x = SPAWN + stage.speed * (tick + 1) * STEP - (body.gap ?? 0);
    const ground = groundAt(stage, body.x, run);
    const nextY = body.y + (body.vy - PHYSICS.gravity * STEP / 2) * STEP;
    body.vy -= PHYSICS.gravity * STEP;
    body.grounded = false;
    body.y = nextY;

    if (ground && body.vy <= 0 && nextY <= ground.level && body.prevY >= ground.level - 2) {
      body.y = ground.level;
      body.fallPit = undefined;
      body.vy = 0;
      body.grounded = true;
      if (!wasGrounded) {
        body.landed = tick;
        run.events.push({ type: 'land', actor: body });
      }
      // Trigger collapsing floor if stepped on
      if (ground.state === 'intact') {
        ground.state = 'cracking';
        ground.triggerTick = tick;
        ground.collapseTick = tick + ground.delayTicks;
        run.events.push({ type: 'crack', hazard: ground, actor: body });
      }
    }

    // Check spring pads when grounded
    if (body.grounded && springs.length) {
      for (const sp of springs) {
        if (
          body.x >= sp.x - 4 &&
          body.x <= sp.x + sp.width + 4 &&
          Math.abs(body.y - (sp.level ?? 0)) <= 4 &&
          body.lastSpringTick !== tick
        ) {
          body.grounded = false;
          body.vy = sp.impulse ?? 430;
          body.lastSpringTick = tick;
          run.springFlash.set(sp.id, tick);
          run.events.push({ type: 'spring', actor: body, spring: sp });
          break;
        }
      }
    }

    // Track pit entry
    if (!ground && !body.fallPit) {
      body.fallPit = stage.pits.find(pit => body.x >= pit.x && body.x < pit.end)
        ?? run.collapsibles.find(c => c.state === 'collapsed' && body.x >= c.x && body.x < c.end);
    }

    // Check static & periodic hazards
    let heroDead = false;
    for (const [raw, before, after] of trapSamples) {
      if (!after) continue;
      if (intersects2D(body, before ?? after, after)) {
        const key = `${raw.id}:${after.cycleIndex ?? 0}`;
        const hit = damageActor(run, body, after.kind, after, key);
        if (hit && body.isHero) {
          heroDead = true;
          break;
        }
        if (hit && !body.isHero && body.alive && after.kind === 'wall') {
          body.y = Math.max(body.y, after.top);
          body.prevY = body.y;
          body.vy = Math.max(body.vy, 110);
          body.grounded = false;
        }
        if (!body.alive) break;
      } else if (!body.isHero && body.prevX <= after.x + after.width && body.x > after.x + after.width) {
        const key = `${raw.id}:${after.cycleIndex ?? 0}`;
        if (!body.hitKeys.has(key)) {
          recordPassedTrap(run, body, raw.id, after.kind, trapLabel(after));
        }
      }
    }
    if (heroDead) break;
    if (!body.alive) continue;

    // Check active dynamic projectiles
    for (const p of run.projectiles) {
      if (!p.active) continue;
      const beforeBox = { x: p.prevX, y: p.prevY, width: p.width, top: p.prevTop ?? (p.prevY + p.height) };
      const afterBox = { x: p.x, y: p.y, width: p.width, top: p.top };
      if (intersects2D(body, beforeBox, afterBox)) {
        const hit = damageActor(run, body, p.style, p, p.uid);
        if (hit) {
          if (body.isHero) {
            heroDead = true;
            break;
          }
          if (!p.pierce) {
            p.active = false;
            run.events.push({ type: 'shatter', projectile: p });
          }
          if (!body.alive) break;
        }
      } else if (!body.isHero && p.prevX + p.width >= body.x - HALF && p.x + p.width < body.x - HALF) {
        if (!body.hitKeys.has(p.uid)) {
          recordPassedTrap(run, body, p.uid, p.style, p.label);
        }
      }
    }
    if (heroDead) break;
    if (!body.alive) continue;

    // Check pit fall
    const pitThreshold = body.isHero ? PHYSICS.fallLimit : -66;
    if (body.y < pitThreshold) {
      const pit = body.fallPit ?? { id: `pit@${Math.round(body.x)}`, kind: 'pit', x: body.x - 20, end: body.x + 20 };
      const pitCause = pit.kind === 'lava' ? 'lava' : pit.state === 'collapsed' ? 'collapse' : 'pit';
      const pitKey = `pit:${pit.id ?? Math.round(pit.x)}`;
      const damaged = damageActor(run, body, pitCause, pit, pitKey);
      if (body.isHero) break;
      if (body.alive) {
        // Surviving multi-HP dead enemy enters ghostly recovery back onto safe ground
        body.recovering = true;
        body.recoveryStartTick = tick;
        body.y = Math.max(body.y, -48);
        body.vy = 0;
        body.grounded = false;
        if (damaged) {
          run.events.push({ type: 'ghost', actor: body, cause: pitCause });
        }
      }
    }
  }

  run.tick++;
  if (run.outcome === 'running' && hero.x >= stage.goal - 1e-8) {
    run.outcome = run.remaining ? 'failed' : 'cleared';
    if (run.remaining) run.cause = 'remaining';
  }
}

export function summarizeFailure(run) {
  const survivors = run.dead.filter(d => d.alive);
  const progressPct = Math.min(100, Math.max(0, Math.round((run.hero.x / run.stage.goal) * 100)));
  return {
    cause: run.cause,
    progressPct,
    remainingCount: run.remaining,
    remainingHp: run.remainingHp,
    totalHp: run.totalHp,
    hitCount: run.log.hits.length,
    survivors: survivors.map(s => ({
      name: s.name,
      hp: s.hp,
      maxHp: s.maxHp,
      passedTraps: s.passedTraps.slice(-2),
    })),
    recentHits: run.log.hits.slice(-3),
  };
}
