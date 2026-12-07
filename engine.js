import { BODY, PHYSICS, SPAWN } from './stages.js?v=20261210-1';

export const STEP = 1 / PHYSICS.hz;
const HALF = BODY.width / 2;

export const TRAP_LABELS = {
  spike: '地面トゲ',
  roof: '頭上トゲ',
  blade: '回転刃',
  gear: '巨大歯車',
  low: '障害物',
  wall: '段差',
  pulse: '床槍',
  pit: '落とし穴',
  deck: '崩れた甲板',
  lava: '溶岩裂け目',
  collapse: '崩落床',
  press: '石柱プレス',
  pendulum: '振り子罠',
  hammer: '振り子ハンマー',
  firebar: '回転火炎棒',
  chomp: '食虫植物',
  snake: '巨大蛇',
  hand: '巨大な手',
  mimic: 'ミミック',
  flame: '火柱',
  lavaWave: '溶岩の波',
  arrow: '矢',
  poisonArrow: '毒矢',
  spear: '槍',
  axe: '戦斧',
  boomerang: 'ブーメラン',
  cannonball: '砲弾',
  fireball: '火球',
  boulder: '大岩',
  ironBall: '鉄球',
  barrel: '大樽',
  snowball: '雪玉',
  skull: '骸骨の頭',
  lavaBall: '溶岩弾',
  rock: '落石',
  icicle: '氷柱',
  arrowRain: '矢の雨',
  statue: '落下石像',
  ember: '溶岩弾',
  lightning: '落雷',
  ghostSwarm: '幽霊の群れ',
  domino: 'ドミノ石柱',
  explosion: '爆発樽',
  barrelBomb: '爆発樽',
  switch: '踏みスイッチ',
  seesaw: 'シーソー床',
  quicksand: '流砂',
  conveyor: 'コンベア',
  iceSlip: '氷床',
  wind: '強風',
  geyser: '間欠泉',
};

export function trapLabel(trap) {
  if (!trap) return '罠';
  if (trap.label) return trap.label;
  if (trap.kind === 'pendulum') {
    if (trap.style === 'hammer') return '振り子ハンマー';
    if (trap.style === 'rigging') return '振り子船具';
    return '振り子斧';
  }
  return TRAP_LABELS[trap.style || trap.kind] || '罠';
}

export function seesawHeightAt(ss, x) {
  const ratio = (ss.mid - x) / Math.max(1, ss.halfW); // +1 at left end, -1 at right end
  return ss.level + ratio * ss.tilt * (ss.maxLift ?? 34);
}

export function geyserState(g, tick) {
  const period = g.period ?? 220;
  const phase = g.phase ?? 0;
  const cycleTick = ((tick + phase) % period + period) % period;
  const activeDur = g.active ?? 54;
  const warn = g.warnTicks ?? 38;
  const isActive = cycleTick < activeDur;
  const warning = !isActive && cycleTick >= period - warn;
  let ext = 0;
  if (isActive) {
    if (cycleTick < 8) ext = cycleTick / 8;
    else if (cycleTick > activeDur - 8) ext = Math.max(0, (activeDur - cycleTick) / 8);
    else ext = 1;
  }
  return {
    active: isActive,
    warning,
    progress: warning ? (cycleTick - (period - warn)) / warn : 0,
    ext,
    h: (g.maxH ?? 128) * ext,
  };
}

export function trapState(trap, tick, run = null) {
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
      const hw = (trap.headW ?? 32) / 2;
      const hh = (trap.headH ?? 24) / 2;
      const halfCycle = Math.floor((tick + phase) / Math.max(1, period / 2));
      const box = {
        ...trap,
        x: cx - hw,
        width: trap.headW ?? 32,
        y: cy - hh,
        top: cy + hh,
        cx,
        cy,
        angle,
        cycleIndex: 0,
      };
      return { active: box, warning: false, progress: 0, angle, cx, cy };
    }

    case 'firebar': {
      const theta = (trap.startAngle ?? 0) + ((tick + phase) / period) * Math.PI * 2 * (trap.dir ?? 1);
      const orbs = [];
      const count = trap.orbs ?? 4;
      const orbR = trap.orbR ?? 8;
      const stepLen = (trap.armLen ?? 76) / count;
      for (let i = 1; i <= count; i++) {
        const dist = i * stepLen;
        const cx = trap.pivotX + Math.cos(theta) * dist;
        const cy = trap.pivotY + Math.sin(theta) * dist;
        orbs.push({ cx, cy, r: orbR, x: cx - orbR, width: orbR * 2, y: cy - orbR, top: cy + orbR });
      }
      const halfCycle = Math.floor((tick + phase) / Math.max(1, period / 2));
      return {
        active: { ...trap, orbs, theta, cycleIndex: 0 },
        warning: false,
        progress: 0,
        theta,
        orbs,
      };
    }

    case 'gear': {
      const movePeriod = trap.movePeriod ?? trap.period ?? 180;
      const movePhase = trap.movePhase ?? trap.phase ?? 0;
      const theta = ((tick + movePhase) / movePeriod) * Math.PI * 2;
      const dx = (trap.moveX ?? 0) * Math.sin(theta);
      const dy = (trap.moveY ?? 0) * (0.5 - 0.5 * Math.cos(theta));
      const moved = {
        ...trap,
        x: trap.x + dx,
        y: trap.y + dy,
        top: trap.top + dy,
        spin: (tick * (trap.spinSpeed ?? 0.09)) * (trap.dir ?? 1),
        cycleIndex: 0,
      };
      return { active: moved, warning: false, progress: 0, moved };
    }

    case 'chomp':
    case 'snake':
    case 'hand':
    case 'mimic': {
      let isActive = false;
      let warning = false;
      let progress = 0;
      let ext = 0;
      let cIdx = cycleIndex;

      if (trap.kind === 'mimic' && trap.triggerX !== undefined) {
        const mState = run?.mimics?.get(trap.id);
        if (mState?.armed) {
          const dt = tick - mState.armedTick;
          const warn = trap.warnTicks ?? 24;
          const dur = trap.active ?? 54;
          if (dt < warn) {
            warning = true;
            progress = dt / warn;
          } else if (dt < warn + dur) {
            isActive = true;
            const adt = dt - warn;
            if (adt < 6) ext = adt / 6;
            else if (adt > dur - 8) ext = Math.max(0, (dur - adt) / 8);
            else ext = 1;
            cIdx = 1;
          }
        }
      } else {
        const activeDur = trap.active ?? 54;
        const warn = trap.warnTicks ?? 38;
        isActive = cycleTick < activeDur;
        warning = !isActive && cycleTick >= period - warn;
        progress = warning ? (cycleTick - (period - warn)) / warn : 0;
        if (isActive) {
          if (cycleTick < 8) ext = cycleTick / 8;
          else if (cycleTick > activeDur - 8) ext = Math.max(0, (activeDur - cycleTick) / 8);
          else ext = 1;
        }
      }

      const closedH = trap.closedH ?? (trap.kind === 'mimic' ? 22 : trap.kind === 'hand' ? 4 : 10);
      const openH = trap.openH ?? (trap.kind === 'snake' ? 66 : trap.kind === 'hand' ? 62 : trap.kind === 'mimic' ? 44 : 54);
      const h = closedH + (openH - closedH) * ext;
      const baseY = trap.baseY ?? trap.y ?? 0;
      const box = isActive
        ? { ...trap, y: baseY, top: baseY + h, ext, cycleIndex: cIdx }
        : null;
      return { active: box, warning, progress, ext, h };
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

export function trapAt(trap, tick, run = null) {
  return trapState(trap, tick, run).active;
}

export function spawnerTelegraph(spawner, tick, run = null) {
  const warn = spawner.telegraphTicks ?? 48;
  const rt = run?.spawnerState?.get(spawner.id);
  const fireTicks = rt ? rt.fireTicks : spawner.fireTicks ?? [];
  for (const ft of fireTicks) {
    if (tick >= ft - warn && tick < ft) {
      return { active: true, progress: (tick - (ft - warn)) / warn, fireTick: ft };
    }
  }
  return null;
}

export function dominoBox(dom, tick) {
  if (dom.state !== 'falling') return null;
  const t = Math.min(1, Math.max(0, (tick - dom.fallTick) / Math.max(1, dom.fallTicks)));
  // Smooth ease-in fall angle: 0 (upright) -> PI/2 (flat)
  const angle = (t * t) * (Math.PI / 2);
  // Active lethal sweep during middle-to-impact phase (t >= 0.28)
  if (t < 0.28) return { angle, active: null, t };
  const dir = dom.dir ?? -1;
  const reach = Math.sin(angle) * dom.height;
  const tipH = Math.max(18, Math.cos(angle) * dom.height + dom.width * 0.5);
  const pivotX = dom.x + dom.width / 2;
  const x0 = dir < 0 ? pivotX - reach : pivotX;
  const x1 = dir < 0 ? pivotX : pivotX + reach;
  return {
    angle,
    t,
    active: {
      id: dom.id,
      kind: 'domino',
      style: 'domino',
      label: 'ドミノ石柱',
      x: Math.min(x0, x1) - 4,
      width: Math.max(dom.width, Math.abs(x1 - x0) + 8),
      y: dom.level,
      top: dom.level + tipH,
    },
  };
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
    lastGroundedTick: 0,
    lastJumpTick: -999,
    jumpedSinceGround: false,
    jumpBufferTicks: 0,
    hurtUntilTick: -100,
    lastDamageLabel: null,
    recovering: false,
    recoveryStartTick: -100,
    ghostUntilTick: -100,
    lastSpringTick: -100,
    lastGeyserTick: -100,
    lastSeesawLaunchTick: -100,
    zoneEffect: null,
    zoneDir: 0,
    prevZoneEffect: null,
    hitKeys: new Set(),
    activeTrapIds: new Set(),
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
  const switches = (stage.switches ?? []).map(s => ({
    ...s,
    pressed: false,
    pressedTick: -1,
  }));
  const dominoes = (stage.dominoes ?? []).map(d => ({
    ...d,
    state: 'standing',
    fallTick: -1,
    angle: 0,
  }));
  const barrels = (stage.barrels ?? []).map(b => ({
    ...b,
    state: 'intact',
    fuseTick: -1,
    explodeTick: -1,
  }));
  const seesaws = (stage.seesaws ?? []).map(s => ({
    ...s,
    tilt: s.initTilt ?? 0,
    angVel: 0,
  }));
  const spawnerState = new Map();
  for (const sp of stage.spawners ?? []) {
    spawnerState.set(sp.id, {
      armed: sp.triggerX === undefined && !sp.waitSwitch,
      armedTick: -1,
      fireTicks: sp.fireTicks ? [...sp.fireTicks] : [],
      firedCount: 0,
    });
  }
  const mimics = new Map();
  for (const t of stage.hazards) {
    if (t.kind === 'mimic' && t.triggerX !== undefined) {
      mimics.set(t.id, { armed: false, armedTick: -1 });
    }
  }
  const totalHp = dead.reduce((sum, a) => sum + a.maxHp, 0);
  return {
    stage,
    hero,
    actors,
    dead,
    collapsibles,
    switches,
    dominoes,
    barrels,
    seesaws,
    spawnerState,
    mimics,
    projectiles: [],
    springFlash: new Map(),
    brokenTargets: new Set(),
    warnedKeys: new Set(),
    allDefeatedEmitted: false,
    lastOneEmitted: false,
    lastChainType: null,
    lastChainTick: -999,
    lastHeroJumpTick: -999,
    closestGap: dead.length ? dead[0].gap : 999,
    dangerNear: false,
    frontDangerUrgent: false,
    jumpReady: true,
    jumpBuffered: false,
    heroForcedAir: false,
    opportunities: [],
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
      chains: [],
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
  const seesaws = run?.seesaws ?? stage.seesaws ?? [];
  if (seesaws.length) {
    const ss = seesaws.find(s => x >= s.x && x < s.end);
    if (ss) {
      return {
        ...ss,
        level: seesawHeightAt(ss, x),
        isSeesaw: true,
        seesawRef: ss,
      };
    }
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

function boxOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.top && a.top > b.y;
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
  body.hurtUntilTick = run.tick + 28;
  body.lastDamageLabel = trapLabel(hazard);

  if (body.hp <= 0) {
    body.alive = false;
    run.remaining--;
    const chainLinked =
      run.tick - (run.lastChainTick ?? -999) <= 75 &&
      (cause === 'domino' || cause === 'explosion' || cause === 'collapse' || cause === 'icicle' || cause === 'rock' || cause === 'snowball' || cause === 'boulder');
    const chainType = chainLinked ? run.lastChainType : null;
    // Strictly verified causal attribution (never claim intentional attack unless physical input->trap link holds)
    const deadJumpedRecently = !body.grounded && body.jumpedSinceGround && (run.tick - (body.lastJumpTick ?? -999)) <= 65;
    const heroJumpedRecently = (run.tick - (run.lastHeroJumpTick ?? -999)) <= 78;
    const trapCenterX = hazard?.x !== undefined ? hazard.x + (hazard.width ?? 0) / 2 : body.x;
    const trapCenterY = hazard?.y !== undefined ? hazard.y + Math.max(0, (hazard.top ?? hazard.y) - hazard.y) / 2 : body.y;
    let causalSource = null;
    if (deadJumpedRecently && ((hazard?.y ?? 0) >= 36 || body.y >= 18)) {
      causalSource = 'syncAirJump';
    } else if (chainLinked && chainType?.startsWith('switch->')) {
      causalSource = 'switchChain';
    } else if (heroJumpedRecently && run.hero.x > trapCenterX + 12) {
      causalSource = 'syncJumpGround';
    }
    recordHit(run, body, cause, hazard, true);
    run.events.push({
      type: 'defeat',
      actor: body,
      cause,
      hazard,
      label: body.lastDamageLabel,
      chainType,
      causalSource,
      trapX: trapCenterX,
      trapY: trapCenterY,
      remainingHp: 0,
    });
    if (run.remaining === 1 && !run.lastOneEmitted && run.dead.length >= 2) {
      const survivor = run.dead.find(d => d.alive);
      if (survivor) {
        run.lastOneEmitted = true;
        run.events.push({ type: 'lastOne', actor: survivor });
      }
    }
    if (run.remaining === 0 && !run.allDefeatedEmitted && run.dead.length > 0) {
      run.allDefeatedEmitted = true;
      run.events.push({
        type: 'allDefeated',
        x: run.hero.x,
        y: run.hero.y,
        finalKill: {
          actorUid: body.uid,
          actorName: body.name,
          label: body.lastDamageLabel,
          cause,
          x: body.x,
          y: body.y,
          chainType,
        },
      });
    }
  } else {
    recordHit(run, body, cause, hazard, false);
    run.events.push({ type: 'damage', actor: body, cause, hazard, label: body.lastDamageLabel, remainingHp: body.hp });
  }
  return true;
}

function recordPassedTrap(run, body, key, kind, label, hintKind = 'ground') {
  if (body.isHero || !body.alive || body.passedKeys.has(key)) return;
  body.passedKeys.add(key);
  const refId = String(key).split(':')[0];
  body.passedTraps.push({
    tick: run.tick,
    x: body.x,
    pct: Math.min(100, Math.max(0, Math.round((body.x / run.stage.goal) * 100))),
    kind,
    label,
    refId,
    hintKind,
  });
  if (body.passedTraps.length > 5) body.passedTraps.shift();
}

function triggerDomino(run, dominoId, source = 'chain') {
  const dom = run.dominoes.find(d => d.id === dominoId);
  if (!dom || dom.state !== 'standing') return false;
  dom.state = 'falling';
  dom.fallTick = run.tick;
  run.events.push({ type: 'domino', domino: dom, source });
  if (source !== 'domino') {
    const chainType = `${source}->domino`;
    run.lastChainType = chainType;
    run.lastChainTick = run.tick;
    run.log.chains.push({ tick: run.tick, type: chainType, id: dominoId });
    run.events.push({ type: 'chain', chainType, x: dom.x + dom.width / 2, y: dom.level + dom.height * 0.7 });
  }
  return true;
}

function detonateBarrel(run, barrel, delayTicks = 0, source = 'touch') {
  if (!barrel || barrel.state === 'exploded') return false;
  if (delayTicks > 0) {
    if (barrel.state === 'fuse') return false;
    barrel.state = 'fuse';
    barrel.fuseTick = run.tick + delayTicks;
    run.log.chains.push({ tick: run.tick, type: `${source}->fuse`, id: barrel.id });
    return true;
  }
  barrel.state = 'exploded';
  barrel.explodeTick = run.tick;
  run.events.push({ type: 'explosion', barrel, source });
  const chainType = `${source}->explosion`;
  run.lastChainType = chainType;
  run.lastChainTick = run.tick;
  run.log.chains.push({ tick: run.tick, type: chainType, id: barrel.id });
  if (source === 'chainBarrel' || source === 'cannonball' || source === 'domino' || source === 'switch') {
    run.events.push({ type: 'chain', chainType, x: barrel.x + barrel.width / 2, y: barrel.y + barrel.height + 16 });
  }

  // Chain-detonate nearby explosive barrels!
  const cx = barrel.x + barrel.width / 2;
  const cy = barrel.y + barrel.height / 2;
  const cr = barrel.chainRadius ?? 138;
  for (const other of run.barrels) {
    if (other === barrel || other.state !== 'intact') continue;
    const ox = other.x + other.width / 2;
    const oy = other.y + other.height / 2;
    if (Math.hypot(ox - cx, oy - cy) <= cr) {
      detonateBarrel(run, other, other.chainDelayTicks ?? 11, 'chainBarrel');
    }
  }
  // Chain-topple nearby dominoes if inside blast
  for (const dom of run.dominoes) {
    if (dom.state !== 'standing') continue;
    const dx = dom.x + dom.width / 2;
    if (Math.abs(dx - cx) <= cr * 0.9) {
      triggerDomino(run, dom.id, 'explosion');
    }
  }
  return true;
}

function armSpawnerNow(run, sp, delayTicks = null) {
  const rt = run.spawnerState.get(sp.id);
  if (!rt || rt.armed) return false;
  rt.armed = true;
  rt.armedTick = run.tick;
  const wait = delayTicks ?? (sp.telegraphTicks ?? 36);
  const offsets = sp.fireOffsets ?? [0];
  rt.fireTicks = offsets.map(off => run.tick + wait + off);
  return true;
}

function activateSwitch(run, sw, actorOrSource) {
  if (sw.pressed) return false;
  sw.pressed = true;
  sw.pressedTick = run.tick;
  run.events.push({ type: 'switch', sw, actor: actorOrSource });

  const targets = Array.isArray(sw.targets) ? sw.targets : sw.target ? [sw.target] : [];
  for (const tgt of targets) {
    if (tgt.kind === 'domino') {
      triggerDomino(run, tgt.id, 'switch');
    } else if (tgt.kind === 'barrel') {
      const b = run.barrels.find(x => x.id === tgt.id);
      if (b) detonateBarrel(run, b, tgt.delayTicks ?? 4, 'switch');
    } else if (tgt.kind === 'spawner') {
      const sp = (run.stage.spawners ?? []).find(x => x.id === tgt.id);
      if (sp) {
        armSpawnerNow(run, sp, tgt.delayTicks ?? sp.telegraphTicks ?? 18);
        run.log.chains.push({ tick: run.tick, type: 'switch->spawner', id: sp.id });
      }
    } else if (tgt.kind === 'collapse') {
      const col = run.collapsibles.find(c => c.id === tgt.id);
      if (col && col.state === 'intact') {
        col.state = 'cracking';
        col.triggerTick = run.tick;
        col.collapseTick = run.tick + (tgt.delayTicks ?? 14);
        run.events.push({ type: 'crack', hazard: col });
        run.log.chains.push({ tick: run.tick, type: 'switch->collapse', id: col.id });
      }
    }
  }
  return true;
}

function stepSpawnersAndProjectiles(run) {
  const { stage, tick, hero } = run;
  const spawners = stage.spawners ?? [];

  for (const sp of spawners) {
    const rt = run.spawnerState.get(sp.id);
    if (!rt) continue;
    if (!rt.armed && !sp.waitSwitch && sp.triggerX !== undefined && hero.x >= sp.triggerX) {
      armSpawnerNow(run, sp, sp.telegraphTicks ?? 44);
    }
    if (!rt.armed) continue;
    const warn = sp.telegraphTicks ?? 48;

    for (let i = 0; i < rt.fireTicks.length; i++) {
      const ft = rt.fireTicks[i];
      if (tick === ft - warn) {
        const wKey = `sp:${sp.id}:${i}`;
        if (!run.warnedKeys.has(wKey)) {
          run.warnedKeys.add(wKey);
          run.events.push({ type: 'telegraph', style: sp.style, motion: sp.motion, x: sp.originX, y: sp.y, spawner: sp });
        }
      }
      if (ft === tick) {
        const stepX = (sp.offsetStepX ?? 0) * i;
        const stepY = (sp.offsetStepY ?? 0) * i;
        const originX = sp.relativeToHero !== undefined
          ? hero.x + sp.relativeToHero + stepX
          : sp.originX + stepX;
        const startY = sp.y + stepY;
        const proj = {
          uid: `${sp.id}:${i}`,
          spawnerId: sp.id,
          motion: sp.motion,
          style: sp.style,
          kind: sp.style,
          label: sp.label || TRAP_LABELS[sp.style] || '飛来物',
          x: originX,
          prevX: originX,
          y: startY,
          prevY: startY,
          baseY: startY,
          width: sp.width,
          height: sp.height,
          top: startY + sp.height,
          vx: sp.vx ?? 0,
          vy: sp.vy ?? 0,
          accelX: sp.accelX ?? 0,
          returnYDelta: sp.returnYDelta ?? 0,
          reversed: false,
          waveAmp: sp.waveAmp ?? 24,
          waveFreq: sp.waveFreq ?? 0.08,
          wavePhase: (sp.wavePhase ?? 0) + i * 0.9,
          gravity: sp.gravity ?? 0,
          restitution: sp.restitution ?? 0,
          maxBounces: sp.maxBounces ?? 0,
          bounces: 0,
          pierce: sp.pierce ?? false,
          growOnHit: sp.growOnHit ?? (sp.style === 'snowball'),
          learn: sp.learn ?? null,
          age: 0,
          ttlTicks: sp.ttlTicks ?? 420,
          angle: 0,
          active: true,
          shatterNext: false,
        };
        run.projectiles.push(proj);
        run.events.push({ type: 'spawn', projectile: proj, spawner: sp });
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

    if (p.motion === 'boomerang') {
      const prevVx = p.vx;
      p.vx += (p.accelX || 360) * STEP;
      p.x += p.vx * STEP;
      if (!p.reversed && prevVx < 0 && p.vx >= 0) {
        p.reversed = true;
      }
      if (p.reversed && p.returnYDelta) {
        const targetY = p.baseY + p.returnYDelta;
        p.y += (targetY - p.y) * 0.08;
      }
      p.angle -= 0.34;
    } else if (p.motion === 'sine') {
      p.x += p.vx * STEP;
      p.y = p.baseY + Math.sin(p.age * p.waveFreq + p.wavePhase) * p.waveAmp;
    } else if (p.motion === 'roller') {
      p.x += p.vx * STEP;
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
      p.x += p.vx * STEP;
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
      p.x += p.vx * STEP;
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
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
    }

    p.top = p.y + p.height;
    p.age++;

    // Projectile -> World Chain Reactions!
    const pBox = { x: p.x, width: p.width, y: p.y, top: p.top };

    // 1) Projectile hits intact explosive barrel -> DETONATE!
    for (const b of run.barrels) {
      if (b.state !== 'intact') continue;
      const bBox = { x: b.x - 4, width: b.width + 8, y: b.y - 4, top: b.y + b.height + 4 };
      if (boxOverlap(pBox, bBox)) {
        detonateBarrel(run, b, 0, p.style);
        if (!p.pierce && p.motion !== 'roller') {
          p.active = false;
          run.events.push({ type: 'shatter', projectile: p });
          break;
        }
      }
    }
    if (!p.active) continue;

    // 2) Rolling boulder / snowball / barrel hits standing domino -> TOPPLE CHAIN!
    if (p.motion === 'roller' || p.motion === 'bounce') {
      for (const dom of run.dominoes) {
        if (dom.state !== 'standing') continue;
        const dBox = { x: dom.x - 2, width: dom.width + 4, y: dom.level, top: dom.level + dom.height };
        if (boxOverlap(pBox, dBox)) {
          triggerDomino(run, dom.id, p.style);
        }
      }
    }

    // 3) Roller triggers floor switch if configured
    if (p.motion === 'roller') {
      for (const sw of run.switches) {
        if (sw.pressed || !sw.byRoller) continue;
        if (p.x + p.width >= sw.x && p.x <= sw.x + sw.width && Math.abs(p.y - sw.level) <= 8) {
          activateSwitch(run, sw, p);
        }
      }
    }

    if (p.age >= p.ttlTicks || p.x + p.width < hero.x - 660 || p.x > hero.x + 1400) {
      p.active = false;
    }
  }

  if (run.projectiles.length > 64) {
    run.projectiles = run.projectiles.filter(p => p.active);
  }
}

function stepWorldMechanisms(run) {
  const { stage, tick, hero } = run;

  // 1. Update collapsing floors
  for (const col of run.collapsibles) {
    if (col.state === 'cracking' && tick >= col.collapseTick) {
      col.state = 'collapsed';
      run.events.push({ type: 'collapse', hazard: col });
    }
  }

  // 2. Update armed mimics (proximity trigger)
  for (const t of stage.hazards) {
    if (t.kind === 'mimic' && t.triggerX !== undefined) {
      const ms = run.mimics.get(t.id);
      if (ms && !ms.armed && hero.x >= t.triggerX) {
        ms.armed = true;
        ms.armedTick = tick;
        run.events.push({ type: 'trapWarn', kind: 'mimic', x: t.x, y: t.y ?? 0 });
      }
    }
    // Emit warning event once per cycle for nearby timed/creature hazards
    if (t.kind === 'snake' || t.kind === 'hand' || t.kind === 'chomp' || t.kind === 'flame' || t.kind === 'press' || t.kind === 'pulse') {
      const hx = t.x ?? 0;
      if (hx >= hero.x - 160 && hx <= hero.x + 620) {
        const st = trapState(t, tick, run);
        if (st.warning) {
          const cIdx = Math.floor((tick + (t.phase ?? 0)) / (t.period ?? 240));
          const wKey = `hz:${t.id}:${cIdx}`;
          if (!run.warnedKeys.has(wKey)) {
            run.warnedKeys.add(wKey);
            run.events.push({ type: 'trapWarn', kind: t.kind, x: hx, y: t.y ?? 0 });
          }
        }
      }
    }
    // Hammer pendulum smashing linked breakable floor!
    if (t.kind === 'pendulum' && t.breakTarget && !run.brokenTargets.has(t.id) && hero.x >= t.pivotX - 18) {
      const st = trapState(t, tick, run);
      if (Math.abs(st.angle) < 0.22 && st.cy <= (t.breakY ?? 56)) {
        const col = run.collapsibles.find(c => c.id === t.breakTarget);
        if (col && col.state !== 'collapsed') {
          col.state = 'cracking';
          col.triggerTick = tick;
          col.collapseTick = tick + (t.breakDelayTicks ?? 10);
          run.brokenTargets.add(t.id);
          run.events.push({ type: 'crack', hazard: col });
          run.events.push({ type: 'chain', chainType: 'hammer->collapse', x: (col.x + col.end) / 2, y: col.level + 28 });
          run.log.chains.push({ tick, type: 'hammer->collapse', id: col.id });
        }
      }
    }
  }

  // Emit geyser warning event once per cycle when nearby
  for (const g of stage.geysers ?? []) {
    if (g.x >= hero.x - 160 && g.x <= hero.x + 560) {
      const gs = geyserState(g, tick);
      if (gs.warning) {
        const cIdx = Math.floor((tick + (g.phase ?? 0)) / (g.period ?? 220));
        const wKey = `gey:${g.id}:${cIdx}`;
        if (!run.warnedKeys.has(wKey)) {
          run.warnedKeys.add(wKey);
          run.events.push({ type: 'trapWarn', kind: 'geyser', x: g.x, y: g.level ?? 0 });
        }
      }
    }
  }

  // 3. Update domino chain cascades
  for (const dom of run.dominoes) {
    if (dom.state !== 'falling') continue;
    const elapsed = tick - dom.fallTick;
    if (dom.nextId && elapsed === dom.chainDelayTicks) {
      triggerDomino(run, dom.nextId, 'domino');
    }
    const db = dominoBox(dom, tick);
    if (db) dom.angle = db.angle;
    // Domino hitting intact explosive barrel!
    if (db?.active) {
      for (const b of run.barrels) {
        if (b.state !== 'intact') continue;
        if (boxOverlap(db.active, { x: b.x, width: b.width, y: b.y, top: b.y + b.height })) {
          detonateBarrel(run, b, 0, 'domino');
        }
      }
    }
    if (elapsed >= dom.fallTicks) {
      dom.state = 'fallen';
      dom.angle = Math.PI / 2;
    }
  }

  // 4. Update explosive barrel fuses
  for (const b of run.barrels) {
    if (b.state === 'fuse' && tick >= b.fuseTick) {
      detonateBarrel(run, b, 0, 'chainBarrel');
    }
  }

  // 5. Update seesaw tilts based on grounded actors
  for (const ss of run.seesaws) {
    let torque = 0;
    for (const body of run.actors) {
      if (!body.alive || !body.grounded) continue;
      if (body.x >= ss.x && body.x <= ss.end) {
        const lever = (body.x - ss.mid) / Math.max(1, ss.halfW); // -1 left, +1 right
        torque += lever * (body.isHero ? (ss.heroWeight ?? 1.45) : 0.75);
      }
    }
    // Positive tilt => right side goes down, left side goes UP
    ss.angVel += (torque * (ss.torqueGain ?? 14.0) - ss.tilt * (ss.springK ?? 3.2)) * STEP;
    ss.angVel *= 0.972;
    ss.tilt = Math.max(-1, Math.min(1, ss.tilt + ss.angVel * STEP));
  }
}

export function advance(run, pressed = false) {
  if (run.outcome !== 'running') return;
  run.events = [];
  const { actors, stage, hero, tick } = run;

  if (pressed) run.log.jumps++;

  // 1. Update interactive world mechanisms
  stepWorldMechanisms(run);

  // 2. Update dynamic spawners & projectiles
  stepSpawnersAndProjectiles(run);

  // 3. Pre-sample nearby static/periodic hazards
  const maxTrackSpan = Math.max(460, stage.lane + 120);
  const minX = hero.x - maxTrackSpan;
  const maxX = hero.x + 220 + stage.speed * STEP;
  const trapSamples = [];
  for (const t of stage.hazards) {
    const reachX = (t.kind === 'pendulum' || t.kind === 'firebar')
      ? [t.pivotX - (t.length ?? t.armLen ?? 120) - 48, t.pivotX + (t.length ?? t.armLen ?? 120) + 48]
      : [t.x - (t.moveX ?? 0) - 24, t.x + t.width + (t.moveX ?? 0) + 24];
    if (reachX[0] > maxX || reachX[1] < minX) continue;
    trapSamples.push([t, trapAt(t, tick, run), trapAt(t, tick + 1, run)]);
  }

  const springs = stage.springs ?? [];
  const zones = stage.zones ?? [];
  const geysers = stage.geysers ?? [];

  // Determine simultaneous jump command with clean pre-landing input buffer (8 ticks ~67ms) & coyote time (7 ticks ~58ms)
  // Prevents double-issuing jumps to dead enemies when Grim queues a landing buffer!
  const COYOTE_TICKS = 7;
  const BUFFER_TICKS = 8;
  const heroCoyote = !hero.grounded && !hero.jumpedSinceGround && hero.vy <= 0 && (tick - hero.lastGroundedTick) <= COYOTE_TICKS;
  const heroGroundNow = groundAt(stage, hero.x, run);
  const heroNearLanding = !hero.grounded && hero.vy <= 0 && heroGroundNow && (hero.y - heroGroundNow.level) <= 34;
  let deferForBuffer = false;
  if (pressed) {
    if (hero.grounded || heroCoyote) {
      hero.jumpBufferTicks = 0;
    } else if (heroNearLanding) {
      hero.jumpBufferTicks = BUFFER_TICKS;
      deferForBuffer = true;
    }
  } else if (hero.jumpBufferTicks > 0) {
    hero.jumpBufferTicks--;
  }
  const fireJumpNow = (pressed && (hero.grounded || heroCoyote)) || (hero.jumpBufferTicks > 0 && hero.grounded);
  if (fireJumpNow) hero.jumpBufferTicks = 0;

  // 4. Advance actors (Grim first, then front-to-back dead)
  for (const body of actors) {
    if (!body.alive) continue;
    const wasGrounded = body.grounded;
    body.prevX = body.x;
    body.prevY = body.y;
    body.prevZoneEffect = body.zoneEffect;
    body.zoneEffect = null;
    body.zoneDir = 0;

    // Ghostly recovery from pit for surviving multi-HP dead
    if (body.recovering) {
      const targetX = hero.x - (body.gap ?? 60);
      body.x += (targetX - body.x) * 0.25 + stage.speed * STEP * 0.75;
      body.x = Math.min(hero.x - 28, Math.max(hero.x - (stage.lane - 34), body.x));
      const ground = groundAt(stage, body.x, run);
      const targetY = ground ? ground.level : 0;
      body.y += (targetY + 14 - body.y) * 0.18;
      body.vy = 0;
      body.grounded = false;
      if (ground && tick - body.recoveryStartTick >= 22) {
        body.y = ground.level;
        body.vy = 0;
        body.grounded = true;
        body.lastGroundedTick = tick;
        body.jumpedSinceGround = false;
        body.recovering = false;
        body.ghostUntilTick = tick + 16;
        body.landed = tick;
        body.fallPit = undefined;
        run.events.push({ type: 'recover', actor: body });
      }
      continue;
    }

    const bodyCanCoyote = body.isHero && heroCoyote;
    const allowAirDeadJump = pressed && !deferForBuffer && !body.isHero && body.grounded;
    if ((fireJumpNow && (body.grounded || bodyCanCoyote)) || allowAirDeadJump) {
      body.grounded = false;
      body.jumpedSinceGround = true;
      body.lastJumpTick = tick;
      if (body.isHero) run.lastHeroJumpTick = tick;
      body.vy = PHYSICS.impulse;
      run.events.push({ type: 'jump', actor: body });
    }

    // Horizontal speed modifiers from zones (quicksand / conveyor / iceSlip / wind)
    let bonusVx = 0;
    for (const z of zones) {
      if (body.x >= z.x && body.x <= z.end) {
        if (z.kind === 'wind') {
          if (!body.grounded && body.y >= (z.yMin ?? 4) && body.y <= (z.yMax ?? 220)) {
            bonusVx += z.windVx ?? -115;
            body.zoneEffect = 'wind';
            body.zoneDir = (z.windVx ?? -115) >= 0 ? 1 : -1;
          }
        } else if (body.grounded && Math.abs(body.y - (z.level ?? 0)) <= 6) {
          bonusVx += z.speedDelta ?? 0;
          body.zoneEffect = z.kind;
          body.zoneDir = (z.speedDelta ?? 0) >= 0 ? 1 : -1;
        }
      }
    }
    if (body.isHero && body.zoneEffect && body.zoneEffect !== body.prevZoneEffect) {
      run.events.push({ type: 'zoneEnter', kind: body.zoneEffect, dir: body.zoneDir, x: body.x, y: body.y });
    }

    body.x += (stage.speed + bonusVx) * STEP;

    // Keep dead enemies inside readable formation bounds behind Grim
    if (!body.isHero) {
      const minAllowedX = hero.x - (stage.lane - 34);
      const maxAllowedX = hero.x - 28;
      if (body.x < minAllowedX) body.x = minAllowedX;
      if (body.x > maxAllowedX) body.x = maxAllowedX;
    }

    const ground = groundAt(stage, body.x, run);
    const nextY = body.y + (body.vy - PHYSICS.gravity * STEP / 2) * STEP;
    body.vy -= PHYSICS.gravity * STEP;
    body.grounded = false;
    body.y = nextY;

    const snapTol = ground?.isSeesaw ? 14 : 2;
    if (ground && body.vy <= 0 && nextY <= ground.level + (ground.isSeesaw && wasGrounded ? 10 : 0) && body.prevY >= ground.level - snapTol) {
      body.y = ground.level;
      body.fallPit = undefined;
      body.vy = 0;
      body.grounded = true;
      body.lastGroundedTick = tick;
      body.jumpedSinceGround = false;
      if (!wasGrounded) {
        body.landed = tick;
        run.events.push({ type: 'land', actor: body });
      }
      // Trigger collapsing floor if stepped on (unless hammerOnly)
      if (ground.state === 'intact' && !ground.hammerOnly) {
        ground.state = 'cracking';
        ground.triggerTick = tick;
        ground.collapseTick = tick + ground.delayTicks;
        run.events.push({ type: 'crack', hazard: ground, actor: body });
      }
      // Seesaw catapult launch if an enemy runs onto an already-raised seesaw ramp!
      if (ground.isSeesaw && !body.isHero && tick - body.lastSeesawLaunchTick > 36) {
        const ss = ground.seesawRef;
        if (ss.tilt > 0.22 && body.x >= ss.x + 10 && body.x <= ss.mid + 16) {
          body.grounded = false;
          body.jumpedSinceGround = true;
          body.vy = ss.launchVy ?? 415;
          body.lastSeesawLaunchTick = tick;
          run.events.push({ type: 'spring', actor: body, spring: ss });
          run.events.push({ type: 'chain', chainType: 'seesaw->launch', x: body.x, y: body.y + 32 });
          run.log.chains.push({ tick, type: 'seesaw->launch', id: ss.id });
        }
      }
    }

    // Check floor pressure switches when grounded
    if (body.grounded && run.switches.length) {
      for (const sw of run.switches) {
        if (sw.pressed) continue;
        if (sw.heroOnly && !body.isHero) continue;
        if (body.x >= sw.x - 4 && body.x <= sw.x + sw.width + 4 && Math.abs(body.y - (sw.level ?? 0)) <= 6) {
          activateSwitch(run, sw, body);
        }
      }
    }

    // Check spring pads when grounded
    if (body.grounded && springs.length) {
      for (const sp of springs) {
        if (
          body.x >= sp.x - 4 &&
          body.x <= sp.x + sp.width + 4 &&
          Math.abs(body.y - (sp.level ?? 0)) <= 6 &&
          body.lastSpringTick !== tick
        ) {
          body.grounded = false;
          body.jumpedSinceGround = true;
          body.vy = sp.impulse ?? 430;
          body.lastSpringTick = tick;
          run.springFlash.set(sp.id, tick);
          run.events.push({ type: 'spring', actor: body, spring: sp });
          break;
        }
      }
    }

    // Check active geysers (updraft launch!)
    if (geysers.length && tick - body.lastGeyserTick > 22) {
      for (const g of geysers) {
        const gs = geyserState(g, tick);
        if (!gs.active || gs.h < 20) continue;
        if (body.x >= g.x - 6 && body.x <= g.x + g.width + 6 && body.y >= (g.level ?? 0) - 4 && body.y <= (g.level ?? 0) + gs.h) {
          body.grounded = false;
          body.jumpedSinceGround = true;
          body.vy = Math.max(body.vy, g.impulse ?? 465);
          body.lastGeyserTick = tick;
          run.events.push({ type: 'geyser', actor: body, geyser: g });
          break;
        }
      }
    }

    // Track pit entry
    if (!ground && !body.fallPit) {
      body.fallPit = stage.pits.find(pit => body.x >= pit.x && body.x < pit.end)
        ?? run.collapsibles.find(c => c.state === 'collapsed' && body.x >= c.x && body.x < c.end);
    }

    // Check static, periodic, rotating & creature hazards (with contact-entry deduplication)
    let heroDead = false;
    const currentTrapIds = new Set();
    for (const [raw, before, after] of trapSamples) {
      if (!after) continue;
      if (raw.kind === 'firebar') {
        let hitOrb = null;
        for (let oi = 0; oi < after.orbs.length; oi++) {
          const orbA = after.orbs[oi];
          const orbB = before?.orbs?.[oi] ?? orbA;
          if (intersects2D(body, orbB, orbA)) {
            hitOrb = orbA;
            break;
          }
        }
        if (hitOrb) {
          currentTrapIds.add(raw.id);
          if (!body.activeTrapIds.has(raw.id)) {
            const key = `${raw.id}:${after.cycleIndex ?? 0}`;
            const hit = damageActor(run, body, 'firebar', { ...after, ...hitOrb }, key);
            if (hit && body.isHero) {
              heroDead = true;
              break;
            }
            if (!body.alive) break;
          }
        }
        continue;
      }

      if (intersects2D(body, before ?? after, after)) {
        currentTrapIds.add(raw.id);
        if (!body.activeTrapIds.has(raw.id)) {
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
        }
      } else if (!body.isHero && body.prevX <= after.x + after.width && body.x > after.x + after.width) {
        const key = `${raw.id}:${after.cycleIndex ?? 0}`;
        if (!body.hitKeys.has(key)) {
          const hintKind = (after.kind === 'roof' || after.kind === 'blade' || after.kind === 'gear' || after.kind === 'firebar' || after.y >= 44) ? 'overhead' : 'ground';
          recordPassedTrap(run, body, raw.id, after.kind, trapLabel(after), hintKind);
        }
      }
    }
    body.activeTrapIds = currentTrapIds;
    if (heroDead) break;
    if (!body.alive) continue;

    // Check falling domino pillars
    for (const dom of run.dominoes) {
      if (dom.state !== 'falling') continue;
      const db = dominoBox(dom, tick);
      if (!db?.active) continue;
      if (intersects2D(body, db.active, db.active)) {
        const hit = damageActor(run, body, 'domino', db.active, `dom:${dom.id}`);
        if (hit && body.isHero) {
          heroDead = true;
          break;
        }
        if (!body.alive) break;
      }
    }
    if (heroDead) break;
    if (!body.alive) continue;

    // Check explosive barrels (contact detonation + active explosion blast)
    for (const b of run.barrels) {
      if (b.state === 'intact' && b.touchDetonate) {
        const bBox = { x: b.x, width: b.width, y: b.y, top: b.y + b.height };
        if (intersects2D(body, bBox, bBox)) {
          detonateBarrel(run, b, 0, body.isHero ? 'heroTouch' : 'deadTouch');
        }
      }
      if (b.state === 'exploded' && tick >= b.explodeTick && tick < b.explodeTick + (b.blastTicks ?? 14)) {
        const r = b.blastRadius ?? 78;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const blastBox = {
          id: b.id,
          kind: 'explosion',
          style: 'explosion',
          label: '爆発する樽',
          x: cx - r,
          width: r * 2,
          y: Math.max(-10, cy - r),
          top: cy + r,
        };
        if (intersects2D(body, blastBox, blastBox)) {
          const hit = damageActor(run, body, 'explosion', blastBox, `exp:${b.id}`);
          if (hit && body.isHero) {
            heroDead = true;
            break;
          }
          if (!body.alive) break;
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
          if (p.growOnHit && p.width < 46) {
            p.width += 4;
            p.height += 4;
            p.top = p.y + p.height;
          }
          if (!p.pierce) {
            p.active = false;
            run.events.push({ type: 'shatter', projectile: p });
          }
          if (!body.alive) break;
        }
      } else if (!body.isHero && p.prevX + p.width >= body.x - HALF && p.x + p.width < body.x - HALF) {
        if (!body.hitKeys.has(p.uid)) {
          recordPassedTrap(run, body, p.spawnerId || p.uid, p.style, p.label, p.y >= 44 ? 'overhead' : 'ground');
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

  // Update dynamic tension metrics, jump availability & real-time physical attack opportunities
  let closestGap = 999;
  const livingDead = [];
  for (const d of run.dead) {
    if (d.alive && !d.recovering) {
      closestGap = Math.min(closestGap, Math.max(0, hero.x - d.x));
      livingDead.push(d);
    }
  }
  run.closestGap = closestGap;
  run.dangerNear =
    run.projectiles.some(p => p.active && p.x >= hero.x - 40 && p.x <= hero.x + 320) ||
    trapSamples.some(([raw, , after]) => after && (raw.x ?? raw.pivotX ?? 0) >= hero.x - 20 && (raw.x ?? raw.pivotX ?? 0) <= hero.x + 260);
  // Front lethal danger priority flag (Sec. 8 & 41: suppress rear visual noise when survival demands focus)
  const frontProjDanger = run.projectiles.some(p =>
    p.active && p.y < 44 && p.x + p.width >= hero.x - 14 && p.x <= hero.x + 225,
  );
  const frontTrapDanger = trapSamples.some(([raw, , after]) => {
    const st = after ? null : trapState(raw, tick, run);
    const activeOrWarn = Boolean(after || st?.warning);
    if (!activeOrWarn) return false;
    const tx = raw.kind === 'pendulum' || raw.kind === 'firebar' ? raw.pivotX : (after?.x ?? raw.x ?? 0);
    const ty = after?.y ?? raw.y ?? 0;
    return ty < 42 && tx >= hero.x - 12 && tx <= hero.x + 210;
  });
  const frontPitDanger =
    stage.pits.some(pit => pit.x <= hero.x + 150 && pit.end >= hero.x - 8) ||
    run.collapsibles.some(c => c.state === 'collapsed' && c.x <= hero.x + 150 && c.end >= hero.x - 8);
  run.frontDangerUrgent = frontProjDanger || frontTrapDanger || frontPitDanger;
  run.jumpReady = hero.grounded || (!hero.jumpedSinceGround && hero.vy <= 0 && (tick - hero.lastGroundedTick) <= COYOTE_TICKS);
  run.jumpBuffered = hero.jumpBufferTicks > 0;
  run.heroForcedAir = !hero.grounded && (tick - hero.lastSpringTick < 78 || tick - hero.lastGeyserTick < 78);

  // Compute physically grounded attack opportunities with exact 2D jump-arc simulation (Ver.6.3 Sec. 5, 6, 23–26)
  const opportunities = [];
  const waitOpportunities = [];
  if (livingDead.length > 0 && hero.alive) {
    // Exact forward tick simulator matching advance() for horizontal / bounce / boomerang / sine projectiles
    const simulateProjectileJump = (p, checkHeroOnly = false) => {
      let px = p.x;
      let py = p.y;
      let pvx = p.vx ?? 0;
      let pvy = p.vy ?? 0;
      let page = p.age ?? 0;
      let preversed = Boolean(p.reversed);
      let pbounces = p.bounces ?? 0;
      const pw = p.width;
      const ph = p.height;

      let hx = hero.x;
      let hy = hero.y;
      let hvy = hero.grounded ? PHYSICS.impulse : hero.vy;
      let heroUnsafe = false;

      const dStates = checkHeroOnly
        ? []
        : livingDead.map(d => ({
            d,
            x: d.x,
            y: d.y,
            vy: (d.grounded || d.y <= 2) ? PHYSICS.impulse : d.vy,
            hit: false,
            hitTick: 999,
            hitX: 0,
            hitY: 0,
          }));

      const maxSteps = 86;
      for (let s = 0; s < maxSteps; s++) {
        // Step projectile (mirrors stepSpawnersAndProjectiles)
        const prevPx = px;
        const prevPy = py;
        if (p.motion === 'boomerang') {
          const prevVx = pvx;
          pvx += (p.accelX || 360) * STEP;
          px += pvx * STEP;
          if (!preversed && prevVx < 0 && pvx >= 0) preversed = true;
          if (preversed && p.returnYDelta) {
            const targetY = (p.baseY ?? p.y) + p.returnYDelta;
            py += (targetY - py) * 0.08;
          }
        } else if (p.motion === 'sine') {
          px += pvx * STEP;
          py = (p.baseY ?? p.y) + Math.sin(page * (p.waveFreq ?? 0.08) + (p.wavePhase ?? 0)) * (p.waveAmp ?? 24);
        } else if (p.motion === 'bounce') {
          px += pvx * STEP;
          pvy -= (p.gravity || 840) * STEP;
          py += pvy * STEP;
          const ground = groundAt(stage, px + pw / 2, run);
          if (ground && pvy < 0 && py <= ground.level && prevPy >= ground.level - 10) {
            if (pbounces < (p.maxBounces ?? 5) && (p.restitution ?? 0) > 0) {
              py = ground.level;
              pvy = Math.abs(pvy) * p.restitution;
              pbounces++;
            } else {
              break;
            }
          }
          if (py < PHYSICS.fallLimit - 60) break;
        } else {
          px += pvx * STEP;
          py += pvy * STEP;
        }
        page++;

        // Step jumping hero
        hx += stage.speed * STEP;
        hvy -= PHYSICS.gravity * STEP;
        hy += hvy * STEP;
        if (hy < 0) {
          hy = 0;
          hvy = 0;
        }

        // Generous hero safety box (+10px horizontal, +6px vertical) guarantees zero false-positive bait deaths!
        if (
          hx + HALF + 10 > Math.min(prevPx, px) &&
          hx - HALF - 10 < Math.max(prevPx, px) + pw &&
          hy + BODY.height + 6 > Math.min(prevPy, py) &&
          hy - 2 < Math.max(prevPy, py) + ph
        ) {
          heroUnsafe = true;
          if (checkHeroOnly) return { heroUnsafe: true, hitTargets: [], interceptPoint: null };
        }

        // Step jumping living dead
        if (!heroUnsafe && dStates.length > 0) {
          const beforeBox = { x: prevPx, y: prevPy, width: pw, top: prevPy + ph };
          const afterBox = { x: px, y: py, width: pw, top: py + ph };
          for (const ds of dStates) {
            const dsPrevX = ds.x;
            const dsPrevY = ds.y;
            ds.x += stage.speed * STEP;
            ds.vy -= PHYSICS.gravity * STEP;
            ds.y += ds.vy * STEP;
            if (ds.y < 0) {
              ds.y = 0;
              ds.vy = 0;
            }
            if (ds.hit) continue;
            // Exact continuous collision check identical to advance()!
            if (intersects2D({ prevX: dsPrevX, x: ds.x, prevY: dsPrevY, y: ds.y }, beforeBox, afterBox)) {
              ds.hit = true;
              ds.hitTick = s;
              ds.hitX = px + pw / 2;
              ds.hitY = py + ph / 2;
            }
          }
        }
      }

      if (heroUnsafe) return { heroUnsafe: true, hitTargets: [], interceptPoint: null };
      const hits = dStates.filter(ds => ds.hit);
      if (!hits.length) return { heroUnsafe: false, hitTargets: [], interceptPoint: null };
      // Chronologically first hit (break ties by frontmost d.x)
      hits.sort((a, b) => (a.hitTick !== b.hitTick ? a.hitTick - b.hitTick : b.d.x - a.d.x));
      if (!p.pierce) {
        return {
          heroUnsafe: false,
          hitTargets: [hits[0].d],
          interceptPoint: { x: hits[0].hitX, y: hits[0].hitY },
        };
      }
      return {
        heroUnsafe: false,
        hitTargets: hits.map(h => h.d),
        interceptPoint: { x: hits[0].hitX, y: hits[0].hitY },
      };
    };

    // First check whether jumping NOW would collide with ANY active overhead/bounce/boomerang projectile!
    let anyJumpBlockingProj = null;
    const candidateProjectiles = [];
    for (const p of run.projectiles) {
      if (!p.active) continue;
      const isCandidate =
        ((p.motion === 'horizontal' || p.motion === 'boomerang' || p.motion === 'sine') && p.y >= 44 && (p.vx ?? 0) < -20) ||
        (p.motion === 'bounce' && (p.vx ?? 0) < -20);
      if (!isCandidate) continue;
      if (p.x > hero.x + 360 || p.x + p.width < hero.x - 440) continue;
      const sim = simulateProjectileJump(p, false);
      candidateProjectiles.push({ p, sim });
      if (sim.heroUnsafe && p.x <= hero.x + 250 && p.x + p.width >= hero.x - 24) {
        if (!anyJumpBlockingProj || Math.abs(p.x - hero.x) < Math.abs(anyJumpBlockingProj.x - hero.x)) {
          anyJumpBlockingProj = p;
        }
      }
    }

    // 1) Overhead & bouncing projectiles: strictly distinguish WAIT (blocking Grim) vs ATTACK READY (100% safe & hits dead!)
    for (const { p, sim } of candidateProjectiles) {
      if (sim.heroUnsafe) {
        if (p.x <= hero.x + 250 && p.x + p.width >= hero.x - 24 && (p.y >= 40 || p.motion === 'bounce')) {
          waitOpportunities.push({
            kind: 'waitOverhead',
            x: p.x + p.width / 2,
            y: p.y + p.height / 2,
            proj: p,
            target: livingDead[0],
            learn: p.learn ?? null,
            priority: p.learn ? 6 : p.motion === 'bounce' ? 4 : 2,
          });
        }
        continue;
      }

      // If ANOTHER projectile would kill Grim on jump right now, NEVER emit baitProjectile! (Sec. 6 & 23)
      if (anyJumpBlockingProj) continue;

      if (sim.hitTargets.length > 0) {
        const targets = sim.hitTargets;
        let bestDead = targets[0];
        if (p.pierce && targets.length > 1) {
          let bestScore = -Infinity;
          for (const d of targets) {
            const dx = (p.x + p.width / 2) - d.x;
            const score = (d.hp === 1 ? 1000 : 0) - Math.abs(dx - 85);
            if (score > bestScore) {
              bestScore = score;
              bestDead = d;
            }
          }
        }
        const isLastDuel = livingDead.length === 1;
        const isVault = stage.theme === 'vault';
        const isEndgameCueStage =
          stage.theme === 'crypt' ||
          stage.theme === 'palace' ||
          stage.theme === 'ice' ||
          isVault;
        const showJumpCue =
          !run.frontDangerUrgent &&
          isEndgameCueStage &&
          (
            (hero.x >= stage.goal * 0.72 && (livingDead.length <= 2 || p.style === 'spear' || p.style === 'skull')) ||
            (isVault && hero.x >= stage.goal * 0.56 && (livingDead.length <= 3 || p.style === 'skull'))
          );
        opportunities.push({
          kind: 'baitProjectile',
          x: p.x + p.width / 2,
          y: p.y + p.height / 2,
          proj: p,
          target: bestDead,
          targets,
          interceptPoint: sim.interceptPoint,
          pierce: Boolean(p.pierce),
          learn: p.learn ?? null,
          showJumpCue,
          priority: (p.learn ? 12 : 6) + (showJumpCue ? 3 : 0) + (isLastDuel ? 4 : 0) + (targets.length >= 2 ? 3 : 0) + (bestDead.hp === 1 ? 2 : 0),
        });
      }
    }

    // 2) Overhead gear / firebar Grim has safely cleared while a living dead approaches it
    if (!anyJumpBlockingProj) {
      for (const [raw, , after] of trapSamples) {
        if (!after || (raw.kind !== 'gear' && raw.kind !== 'firebar')) continue;
        const tx = raw.kind === 'firebar' ? raw.pivotX : after.x + after.width / 2;
        const ty = raw.kind === 'firebar' ? raw.pivotY : (after.y + after.top) / 2;
        const halfSpan = raw.kind === 'firebar' ? (raw.armLen ?? 58) * 0.65 : after.width / 2;
        if (tx + halfSpan > hero.x - HALF - 6) continue;
        let bestDead = null;
        let bestScore = -Infinity;
        for (const d of livingDead) {
          const dx = tx - d.x;
          if (dx >= 10 && dx <= 190) {
            const score = (d.hp === 1 ? 1000 : 0) - dx;
            if (score > bestScore) {
              bestScore = score;
              bestDead = d;
            }
          }
        }
        if (bestDead) {
          opportunities.push({
            kind: 'baitTrap',
            x: tx,
            y: ty,
            target: bestDead,
            targets: [bestDead],
            learn: null,
            priority: 3 + (bestDead.hp === 1 ? 2 : 0),
          });
        }
      }
    }

    // 3) Unpressed hero floor switch ahead of Grim while dead pursue in chain range
    for (const sw of run.switches ?? []) {
      if (sw.pressed) continue;
      const dx = sw.x - hero.x;
      if (dx >= -24 && dx <= 240) {
        const target = livingDead.find(d => d.hp === 1 && hero.x - d.x >= 45 && hero.x - d.x <= 340)
          ?? livingDead.find(d => hero.x - d.x >= 45 && hero.x - d.x <= 340);
        if (target) {
          opportunities.push({
            kind: 'switchReady',
            x: sw.x + sw.width / 2,
            y: (sw.level ?? 0) + 12,
            target,
            targets: [target],
            sw,
            learn: sw.learn ?? null,
            priority: sw.learn ? 11 : 4,
          });
        }
      }
    }
  }

  // Visual priority discipline (Sec. 6, 23, 25): show ONLY the single most important cue at a time!
  // If an overhead/bounce projectile blocks Grim right now, prioritize waitOverhead over rear baits.
  if (waitOpportunities.length > 0 && opportunities.every(o => o.kind !== 'switchReady')) {
    waitOpportunities.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    run.opportunities = waitOpportunities.slice(0, 1);
  } else {
    const merged = [...opportunities, ...waitOpportunities];
    merged.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    run.opportunities = merged.slice(0, 1);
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
  const skippedSwitches = (run.switches ?? []).filter(sw => !sw.pressed && sw.x + sw.width < run.hero.x - 8);
  const retryHighlightIds = new Set();
  const retryHints = [];
  const seenHintKeys = new Set();

  const primarySurvivor = survivors[0] ?? null;
  for (const sw of skippedSwitches) {
    retryHighlightIds.add(sw.id);
    if (primarySurvivor && !seenHintKeys.has(sw.id)) {
      seenHintKeys.add(sw.id);
      retryHints.push({
        refId: sw.id,
        label: '踏みスイッチ',
        actorUid: primarySurvivor.uid,
        actorName: primarySurvivor.name,
        hintKind: 'switch',
      });
    }
  }
  for (const s of survivors) {
    for (const t of s.passedTraps.slice(-2)) {
      if (!t.refId) continue;
      retryHighlightIds.add(t.refId);
      const hk = `${t.refId}:${s.uid}`;
      if (!seenHintKeys.has(hk)) {
        seenHintKeys.add(hk);
        retryHints.push({
          refId: t.refId,
          label: t.label,
          actorUid: s.uid,
          actorName: s.name,
          hintKind: t.hintKind || 'ground',
        });
      }
    }
  }
  return {
    cause: run.cause,
    impactLabel: run.impact?.label,
    progressPct,
    remainingCount: run.remaining,
    remainingHp: run.remainingHp,
    totalHp: run.totalHp,
    hitCount: run.log.hits.length,
    unpressedSwitches: skippedSwitches.length,
    retryHighlightIds: [...retryHighlightIds],
    retryHints: retryHints.slice(-6),
    survivors: survivors.map(s => ({
      uid: s.uid,
      name: s.name,
      hp: s.hp,
      maxHp: s.maxHp,
      passedTraps: s.passedTraps.slice(-2),
    })),
    recentHits: run.log.hits.slice(-3),
  };
}
