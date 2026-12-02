import { STAGES, PHYSICS } from '../stages.js?v=20261210-1';
import { advance, start } from '../engine.js?v=20261210-1';

function simulateTicks(stage, jumpTicks) {
  const run = start(stage);
  const jumpSet = new Set(jumpTicks);
  const maxTicks = Math.ceil((stage.seconds + 4) * PHYSICS.hz);
  let maxSingleTickLossPerActor = 0;
  let remAt25Pct = stage.actors.length;
  let checked25 = false;

  while (run.outcome === 'running' && run.tick < maxTicks) {
    const hpBefore = new Map(run.dead.map(d => [d.uid, d.hp]));
    advance(run, jumpSet.has(run.tick));
    if (!checked25 && run.hero.x >= stage.goal * 0.25) {
      remAt25Pct = run.remaining;
      checked25 = true;
    }
    for (const d of run.dead) {
      const loss = hpBefore.get(d.uid) - d.hp;
      if (loss > maxSingleTickLossPerActor) maxSingleTickLossPerActor = loss;
    }
  }
  const lastDefeatPct = run.log.hits.filter(h => h.defeated).reduce((m, h) => Math.max(m, h.pct), 0);
  return { run, maxSingleTickLossPerActor, remAt25Pct, lastDefeatPct };
}

function resolveCues(stage, mode = 'active') {
  const run = start(stage);
  const maxTicks = Math.ceil((stage.seconds + 4) * PHYSICS.hz);
  const fired = new Set();
  const recordedTicks = [];

  while (run.outcome === 'running' && run.tick < maxTicks) {
    let press = false;
    for (let i = 0; i < stage.cues.length; i++) {
      if (fired.has(i)) continue;
      const c = stage.cues[i];
      if (mode === 'active') {
        if (c.jumpX !== undefined) {
          if (run.hero.x >= c.jumpX) { fired.add(i); press = true; break; }
        } else if (c.tick !== undefined && run.tick === c.tick) {
          fired.add(i); press = true; break;
        }
      } else {
        if (c.survX !== undefined) {
          if (c.survX !== null && run.hero.x >= c.survX) { fired.add(i); press = true; break; }
        } else if (c.terrain !== undefined && c.terrain !== null && run.tick === c.terrain) {
          fired.add(i); press = true; break;
        }
      }
    }
    if (press) recordedTicks.push(run.tick);
    advance(run, press);
  }
  return recordedTicks;
}

function simulatePredicate(stage, fn) {
  const run = start(stage);
  const maxTicks = Math.ceil((stage.seconds + 4) * PHYSICS.hz);
  while (run.outcome === 'running' && run.tick < maxTicks) {
    advance(run, fn(run));
  }
  return run;
}

function measureTolerance(stage, jumpTicks) {
  const { run: base } = simulateTicks(stage, jumpTicks);
  if (base.outcome !== 'cleared') return null;
  const okAt = (idx, t) => {
    const mod = [...jumpTicks];
    mod[idx] = t;
    return simulateTicks(stage, mod).run.outcome === 'cleared';
  };
  const results = [];
  for (let i = 0; i < jumpTicks.length; i++) {
    const t0 = jumpTicks[i];
    let lo = 0;
    while (lo > -60 && okAt(i, t0 + lo - 4)) lo -= 4;
    while (lo > -60 && okAt(i, t0 + lo - 1)) lo--;
    let hi = 0;
    while (hi < 60 && okAt(i, t0 + hi + 4)) hi += 4;
    while (hi < 60 && okAt(i, t0 + hi + 1)) hi++;
    const spanTicks = hi - lo + 1;
    results.push({
      index: i,
      tick: t0,
      sec: +(t0 / PHYSICS.hz).toFixed(2),
      spanTicks,
      spanMs: Math.round((spanTicks / PHYSICS.hz) * 1000),
    });
  }
  return results;
}

// Measure spacing between distinct action beats (hazards/spawners/pits/collapsibles/zones/geysers/barrels)
function measureBeatGaps(stage) {
  const xs = [];
  for (const h of stage.hazards ?? []) xs.push(h.x ?? h.pivotX ?? 0);
  for (const sp of stage.spawners ?? []) {
    // Use approximate encounter X (triggerX or originX shifted)
    const encX = sp.motion === 'drop'
      ? sp.originX
      : sp.triggerX !== undefined
        ? sp.triggerX + stage.speed * 1.1
        : Math.min(stage.goal, sp.originX - Math.abs(sp.vx || 300) * 1.0);
    xs.push(encX);
  }
  for (const p of stage.pits ?? []) xs.push(p.x);
  for (const c of stage.collapsibles ?? []) xs.push(c.x);
  for (const g of stage.geysers ?? []) xs.push(g.x);
  for (const s of stage.springs ?? []) xs.push(s.x);
  for (const b of stage.barrels ?? []) xs.push(b.x);
  for (const z of stage.zones ?? []) xs.push(z.x);

  const filtered = xs.filter(x => x > 120 && x < stage.goal - 60).sort((a, b) => a - b);
  // Deduplicate simultaneous combo elements within 240px (~0.75s) into beats
  const beats = [];
  for (const x of filtered) {
    if (!beats.length || x - beats[beats.length - 1] > 240) beats.push(x);
  }
  const gaps = [];
  for (let i = 1; i < beats.length; i++) {
    gaps.push((beats[i] - beats[i - 1]) / stage.speed);
  }
  const firstSec = beats.length ? beats[0] / stage.speed : 0;
  const tailSec = beats.length ? (stage.goal - beats[beats.length - 1]) / stage.speed : 0;
  const maxGap = gaps.length ? Math.max(...gaps) : 0;
  const minGap = gaps.length ? Math.min(...gaps) : 0;
  const avgGap = gaps.length ? gaps.reduce((s, v) => s + v, 0) / gaps.length : 0;
  return {
    beats: beats.length,
    firstSec: +firstSec.toFixed(2),
    minGap: +minGap.toFixed(2),
    avgGap: +avgGap.toFixed(2),
    maxGap: +maxGap.toFixed(2),
    tailSec: +tailSec.toFixed(2),
  };
}

// Section 16 regression test: continuous contact across half-cycle boundary MUST deduct at most 1 HP!
function testContinuousContactDeduplication() {
  const synthStage = {
    index: 99,
    name: 'ContinuousContactTest',
    speed: 200,
    seconds: 3,
    goal: 600,
    lane: 400,
    actors: [{ id: 'knight', name: 'TestKnight', color: '#fff', look: 'helm', gap: 80, hp: 3 }],
    land: [{ x: -400, end: 800, level: 0 }],
    pits: [],
    collapsibles: [],
    springs: [],
    spawners: [],
    zones: [],
    seesaws: [],
    geysers: [],
    switches: [],
    dominoes: [],
    barrels: [],
    // Stationary gear & firebar whose halfCycle boundary falls right while knight overlaps them
    hazards: [
      { id: 'test_gear', kind: 'gear', x: 60, width: 60, y: 0, top: 48, moveX: 0, moveY: 0, movePeriod: 20, movePhase: 0 },
      { id: 'test_fb', kind: 'firebar', pivotX: 260, pivotY: 20, armLen: 36, orbs: 3, orbR: 12, period: 16, phase: 0, dir: 1 },
    ],
    cues: [],
  };
  const run = start(synthStage);
  // Make hero fly safely above so only the knight passes through gear & firebar continuously
  for (let t = 0; t < 300; t++) {
    run.hero.y = 140;
    run.hero.prevY = 140;
    run.hero.vy = 0;
    advance(run, false);
  }
  const gearHits = run.log.hits.filter(h => h.cause === 'gear').length;
  const fbHits = run.log.hits.filter(h => h.cause === 'firebar').length;
  return { pass: gearHits === 1 && fbHits <= 1, gearHits, fbHits };
}

// Ver.6.2 ST1 Beat 1 check: jumping on ANY tick where 'baitProjectile' shows MUST NEVER kill Grim & MUST hit the displayed target!
function testStage1BaitArrowSafety() {
  const st1 = STAGES[0];
  const probe = start(st1);
  const baitChecks = [];
  for (let t = 0; t < 420; t++) {
    advance(probe, false);
    const opp = probe.opportunities.find(o => o.kind === 'baitProjectile' && o.learn === 'highArrow');
    if (opp) {
      baitChecks.push({ tick: probe.tick, expectedTarget: opp.target?.name });
    }
  }
  let heroDeaths = 0;
  let pharaohHits = 0;
  let targetMismatches = 0;
  for (const { tick: jt, expectedTarget } of baitChecks) {
    const r = start(st1);
    for (let t = 0; t < jt + 90 && r.outcome === 'running'; t++) {
      advance(r, r.tick === jt);
    }
    if (r.outcome === 'failed') heroDeaths++;
    const arrowHit = r.log.hits.find(h => h.cause === 'arrow');
    if (arrowHit && arrowHit.actorName === '怒れるファラオ') pharaohHits++;
    if (arrowHit && expectedTarget && arrowHit.actorName !== expectedTarget) targetMismatches++;
  }
  const windowMs = Math.round((baitChecks.length / PHYSICS.hz) * 1000);
  const pharaohMs = Math.round((pharaohHits / PHYSICS.hz) * 1000);
  return {
    pass: baitChecks.length > 0 && heroDeaths === 0 && targetMismatches === 0 && pharaohMs >= 260,
    windowMs,
    pharaohMs,
    heroDeaths,
    targetMismatches,
    totalTicks: baitChecks.length,
  };
}

// Ver.6.3 Climax Lone-Survivor Snipe Test (ST3 Knight, ST7 Keeper, FINAL Pharaoh gap=56, FINAL King gap=390!)
function testClimaxLoneSurvivor(stageIndex, survivorId, afterSec, minClearMs = 240) {
  const stage = STAGES[stageIndex];
  const survTicks = resolveCues(stage, 'survival');
  const survSet = new Set(survTicks);
  const startTick = Math.round(afterSec * PHYSICS.hz);

  const prepRun = () => {
    const r = start(stage);
    while (r.outcome === 'running' && r.tick < startTick) {
      advance(r, survSet.has(r.tick));
    }
    // Force exact climax lone-survivor state: ONLY the target survivor remains at HP 1!
    for (const d of r.dead) {
      if (d.id === survivorId) {
        d.alive = true;
        d.hp = 1;
      } else {
        d.alive = false;
        d.hp = 0;
      }
    }
    r.remaining = 1;
    r.remainingHp = 1;
    return r;
  };

  // Post-climax survival escape jumps (e.g. FINAL's exit pit at 27.60s)
  const postSurvSet = new Set(survTicks.filter(t => t > startTick + 120));

  const probe = prepRun();
  const baitTicks = [];
  const maxTicks = Math.ceil((stage.seconds + 2) * PHYSICS.hz);
  while (probe.outcome === 'running' && probe.tick < maxTicks) {
    advance(probe, postSurvSet.has(probe.tick));
    if (probe.opportunities.some(o => o.kind === 'baitProjectile' && o.targets?.some(t => t.id === survivorId))) {
      baitTicks.push(probe.tick);
    }
  }
  let clearedCount = 0;
  let heroDeaths = 0;
  for (const jt of baitTicks) {
    const r = prepRun();
    while (r.outcome === 'running' && r.tick < maxTicks) {
      advance(r, r.tick === jt || postSurvSet.has(r.tick));
    }
    if (r.outcome === 'cleared') clearedCount++;
    else if (r.cause !== 'remaining') heroDeaths++;
  }
  const clearMs = Math.round((clearedCount / PHYSICS.hz) * 1000);
  return { pass: heroDeaths === 0 && clearMs >= minClearMs, clearMs, baitCount: baitTicks.length, clearedCount, heroDeaths };
}

console.log('=== PROJECT GRIM Ver.6.3 FULL 8-STAGE VERIFICATION ===\n');

const dedup = testContinuousContactDeduplication();
console.log(`[Sec.16 Contact-Entry Multi-Hit Test] pass=${dedup.pass} (gearHits=${dedup.gearHits}, firebarHits=${dedup.fbHits})`);
const baitSafety = testStage1BaitArrowSafety();
console.log(`[Ver.6.3 ST1 High-Arrow Bait Safety] pass=${baitSafety.pass} (baitWindow=${baitSafety.windowMs}ms, pharaohWindow=${baitSafety.pharaohMs}ms, mismatches=${baitSafety.targetMismatches}, heroDeaths=${baitSafety.heroDeaths}/${baitSafety.totalTicks})`);
const st3Knight = testClimaxLoneSurvivor(2, 'knight', 20.9, 240);
console.log(`[Ver.6.3 ST3 Climax Lone Knight Snipe] pass=${st3Knight.pass} (clearWindow=${st3Knight.clearMs}ms, heroDeaths=${st3Knight.heroDeaths}/${st3Knight.baitCount})`);
const st7Keeper = testClimaxLoneSurvivor(6, 'keeper', 23.2, 240);
console.log(`[Ver.6.3 ST7 Climax Lone Keeper Snipe] pass=${st7Keeper.pass} (clearWindow=${st7Keeper.clearMs}ms, heroDeaths=${st7Keeper.heroDeaths}/${st7Keeper.baitCount})`);
const finalPharaoh = testClimaxLoneSurvivor(7, 'pharaoh', 23.6, 300);
console.log(`[Ver.6.3 FINAL Climax Lone Pharaoh (gap 56)] pass=${finalPharaoh.pass} (clearWindow=${finalPharaoh.clearMs}ms, heroDeaths=${finalPharaoh.heroDeaths}/${finalPharaoh.baitCount})`);
const finalKing = testClimaxLoneSurvivor(7, 'king', 23.6, 300);
console.log(`[Ver.6.3 FINAL Climax Lone King (gap 390)] pass=${finalKing.pass} (clearWindow=${finalKing.clearMs}ms, heroDeaths=${finalKing.heroDeaths}/${finalKing.baitCount})\n`);

let allCleared = true;
let allSurvivalLeftDead = true;
let allLowRoof = true;
let allNoEarlyWipe = true;
let allMaxTickOne = true;
let allLateFinish = true;
let allTightPacing = true;

for (const stage of STAGES) {
  const activeTicks = resolveCues(stage, 'active');
  const survTicks = resolveCues(stage, 'survival');

  const { run: clearRun, maxSingleTickLossPerActor, remAt25Pct, lastDefeatPct } = simulateTicks(stage, activeTicks);
  const { run: survRun } = simulateTicks(stage, survTicks);
  const { run: noJumpRun } = simulateTicks(stage, []);
  const mashRun = simulatePredicate(stage, () => true);
  const rhythmRun = simulatePredicate(stage, r => r.tick > 0 && r.tick % 130 === 0);
  const pacing = measureBeatGaps(stage);

  if (clearRun.outcome !== 'cleared') allCleared = false;
  if (!(survRun.outcome === 'failed' && survRun.cause === 'remaining' && survRun.remainingHp > 0)) {
    allSurvivalLeftDead = false;
  }
  if (maxSingleTickLossPerActor > 1) allMaxTickOne = false;
  if (remAt25Pct <= 0) allNoEarlyWipe = false;
  if (lastDefeatPct < 72) allLateFinish = false;
  if (pacing.maxGap > 2.75) allTightPacing = false;

  const label = stage.index === 7 ? 'FINAL' : `ST${stage.index + 1}`;
  const roofHits = clearRun.log.hits.filter(h => h.cause === 'roof' || h.cause === 'blade').length;
  const roofRatio = clearRun.log.hits.length ? Math.round((roofHits / clearRun.log.hits.length) * 100) : 0;
  if (roofRatio > 34) allLowRoof = false;

  const hitSummary = clearRun.log.hits.map(h => `${h.pct}%:${h.actorName}(${h.cause})`).join(' | ');
  const chains = clearRun.log.chains.map(c => c.type).join(', ') || 'none';

  console.log(`[${label}] ${stage.name} (${stage.seconds}s, spd=${stage.speed}) | Dead:${stage.actors.length} | HP:${stage.totalHp} (${stage.actors.map(a => a.hp).join('・')})`);
  console.log(`  Pacing: beats=${pacing.beats} | first=${pacing.firstSec}s | gap min=${pacing.minGap}s avg=${pacing.avgGap}s max=${pacing.maxGap}s | tail=${pacing.tailSec}s`);
  console.log(`  Active Clear (${activeTicks.length} jumps): ${clearRun.outcome.toUpperCase()} | rem=${clearRun.remaining} (HP ${clearRun.remainingHp}/${clearRun.totalHp}) | roof=${roofHits}/${clearRun.log.hits.length} (${roofRatio}%) | rem@25%=${remAt25Pct} | lastKill=${lastDefeatPct}% | maxTickLoss=${maxSingleTickLossPerActor}`);
  console.log(`    Chains fired: ${chains}`);
  console.log(`    Hits: ${hitSummary}`);
  if (clearRun.outcome === 'cleared') {
    const tol = measureTolerance(stage, activeTicks);
    const minTol = Math.min(...tol.map(t => t.spanMs));
    console.log(`    Min window: ${minTol}ms | All: ${tol.map(t => `${t.sec}s:${t.spanMs}ms`).join(', ')}`);
  } else {
    console.log(`    FAIL: cause=${clearRun.cause} @ ${(clearRun.tick / 120).toFixed(2)}s (hero.x=${Math.round(clearRun.hero.x)})`);
    const surv = clearRun.dead.filter(d => d.alive).map(d => `${d.name}(${d.hp}/${d.maxHp})`).join(', ');
    if (surv) console.log(`    Survivors: ${surv}`);
  }
  const survSweep = [-12, -6, 0, 6, 12].map(d => {
    const shifted = survTicks.map(t => Math.max(1, t + d));
    const { run: sr } = simulateTicks(stage, shifted);
    return { d, outcome: sr.outcome, cause: sr.cause ?? 'ok', rem: sr.remaining, hp: sr.remainingHp };
  });
  const anySurvCleared = survSweep.some(s => s.outcome === 'cleared');
  if (anySurvCleared) allSurvivalLeftDead = false;

  console.log(`  Survival-only (${survTicks.length} jumps): ${survRun.outcome} (${survRun.cause ?? 'ok'}) | rem=${survRun.remaining} (HP ${survRun.remainingHp}/${survRun.totalHp}) @ ${(survRun.tick / 120).toFixed(2)}s | Sweep(±100ms): ${anySurvCleared ? 'WARN-CLEARED' : '0/5 cleared'}`);
  console.log(`  No-jump: ${noJumpRun.outcome}(${noJumpRun.cause}@${(noJumpRun.tick / 120).toFixed(2)}s) | Mash: ${mashRun.outcome}(${mashRun.cause}@${(mashRun.tick / 120).toFixed(2)}s) | Rhythm: ${rhythmRun.outcome}(${rhythmRun.cause}@${(rhythmRun.tick / 120).toFixed(2)}s)\n`);
}

console.log(`SUMMARY: dedup=${dedup.pass} | baitSafe=${baitSafety.pass} | st3Knight=${st3Knight.pass} | st7Keeper=${st7Keeper.pass} | finalPharaoh=${finalPharaoh.pass} | finalKing=${finalKing.pass} | allCleared=${allCleared} | allSurvivalLeftDead=${allSurvivalLeftDead} | allLowRoof=${allLowRoof} | allNoEarlyWipe=${allNoEarlyWipe} | allMaxTickOne=${allMaxTickOne} | allLateFinish=${allLateFinish} | allTightPacing=${allTightPacing}`);
if (!dedup.pass || !baitSafety.pass || !st3Knight.pass || !st7Keeper.pass || !finalPharaoh.pass || !finalKing.pass || !allCleared || !allSurvivalLeftDead || !allLowRoof || !allNoEarlyWipe || !allMaxTickOne || !allLateFinish || !allTightPacing) {
  process.exitCode = 1;
}
