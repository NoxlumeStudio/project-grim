import { STAGES, PHYSICS } from '../stages.js?v=20261203-1';
import { advance, start } from '../engine.js?v=20261203-1';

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
  const results = [];
  for (let i = 0; i < jumpTicks.length; i++) {
    const t0 = jumpTicks[i];
    let lo = 0;
    while (lo > -60) {
      const mod = [...jumpTicks];
      mod[i] = t0 + lo - 1;
      if (simulateTicks(stage, mod).run.outcome === 'cleared') lo--;
      else break;
    }
    let hi = 0;
    while (hi < 60) {
      const mod = [...jumpTicks];
      mod[i] = t0 + hi + 1;
      if (simulateTicks(stage, mod).run.outcome === 'cleared') hi++;
      else break;
    }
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

console.log('=== PROJECT GRIM Ver.5.0 FULL 8-STAGE VERIFICATION ===\n');

let allCleared = true;
let allSurvivalLeftDead = true;
let allLowRoof = true;
let allNoEarlyWipe = true;
let allMaxTickOne = true;

for (const stage of STAGES) {
  const activeTicks = resolveCues(stage, 'active');
  const survTicks = resolveCues(stage, 'survival');

  const { run: clearRun, maxSingleTickLossPerActor, remAt25Pct, lastDefeatPct } = simulateTicks(stage, activeTicks);
  const { run: survRun } = simulateTicks(stage, survTicks);
  const { run: noJumpRun } = simulateTicks(stage, []);
  const mashRun = simulatePredicate(stage, () => true);
  const rhythmRun = simulatePredicate(stage, r => r.tick > 0 && r.tick % 130 === 0);

  if (clearRun.outcome !== 'cleared') allCleared = false;
  if (!(survRun.outcome === 'failed' && survRun.cause === 'remaining' && survRun.remainingHp > 0)) {
    allSurvivalLeftDead = false;
  }
  if (maxSingleTickLossPerActor > 1) allMaxTickOne = false;
  if (remAt25Pct <= 0) allNoEarlyWipe = false;

  const label = stage.index === 7 ? 'FINAL' : `ST${stage.index + 1}`;
  const roofHits = clearRun.log.hits.filter(h => h.cause === 'roof' || h.cause === 'blade').length;
  const roofRatio = clearRun.log.hits.length ? Math.round((roofHits / clearRun.log.hits.length) * 100) : 0;
  if (roofRatio > 34) allLowRoof = false;

  const hitSummary = clearRun.log.hits.map(h => `${h.pct}%:${h.actorName}(${h.cause})`).join(' | ');
  const chains = clearRun.log.chains.map(c => c.type).join(', ') || 'none';

  console.log(`[${label}] ${stage.name} | Dead:${stage.actors.length} | HP:${stage.totalHp} (${stage.actors.map(a => a.hp).join('・')})`);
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

console.log(`SUMMARY: allCleared=${allCleared} | allSurvivalLeftDead=${allSurvivalLeftDead} | allLowRoof=${allLowRoof} | allNoEarlyWipe=${allNoEarlyWipe} | allMaxTickOne=${allMaxTickOne}`);
if (!allCleared || !allSurvivalLeftDead || !allLowRoof || !allNoEarlyWipe || !allMaxTickOne) {
  process.exitCode = 1;
}
