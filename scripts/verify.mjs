import { STAGES, PHYSICS } from '../stages.js?v=20261202-4';
import { advance, start } from '../engine.js?v=20261202-4';

function simulate(stage, jumpTicks) {
  const run = start(stage);
  const jumpSet = new Set(jumpTicks);
  const maxTicks = Math.ceil((stage.seconds + 3) * PHYSICS.hz);
  let ghostEvents = 0;
  let recoverEvents = 0;
  let maxSingleTickLossPerActor = 0;

  while (run.outcome === 'running' && run.tick < maxTicks) {
    const hpBefore = new Map(run.dead.map(d => [d.uid, d.hp]));
    advance(run, jumpSet.has(run.tick));
    for (const d of run.dead) {
      const loss = hpBefore.get(d.uid) - d.hp;
      if (loss > maxSingleTickLossPerActor) maxSingleTickLossPerActor = loss;
    }
    for (const ev of run.events) {
      if (ev.type === 'ghost') ghostEvents++;
      if (ev.type === 'recover') recoverEvents++;
    }
  }
  return { run, ghostEvents, recoverEvents, maxSingleTickLossPerActor };
}

function simulatePredicate(stage, fn) {
  const run = start(stage);
  const maxTicks = Math.ceil((stage.seconds + 3) * PHYSICS.hz);
  while (run.outcome === 'running' && run.tick < maxTicks) {
    advance(run, fn(run));
  }
  return run;
}

function measureTolerance(stage, jumpTicks) {
  const { run: base } = simulate(stage, jumpTicks);
  if (base.outcome !== 'cleared') return null;
  const results = [];
  for (let i = 0; i < jumpTicks.length; i++) {
    const t0 = jumpTicks[i];
    let lo = 0;
    while (lo > -60) {
      const mod = [...jumpTicks];
      mod[i] = t0 + lo - 1;
      if (simulate(stage, mod).run.outcome === 'cleared') lo--;
      else break;
    }
    let hi = 0;
    while (hi < 60) {
      const mod = [...jumpTicks];
      mod[i] = t0 + hi + 1;
      if (simulate(stage, mod).run.outcome === 'cleared') hi++;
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

console.log('=== PROJECT GRIM Ver.4.0 VERIFICATION (ST1 REDESIGN + ST2-8 REGRESSION) ===\n');

let allCleared = true;
let allSurvivalLeftDead = true;

for (const stage of STAGES) {
  const baseCues = stage.cues.map(c => c.tick).sort((a, b) => a - b);
  const survivalCues = stage.cues.filter(c => c.terrain !== null).map(c => c.terrain).sort((a, b) => a - b);

  const { run: clearRun, ghostEvents, recoverEvents, maxSingleTickLossPerActor } = simulate(stage, baseCues);
  const { run: survRun } = simulate(stage, survivalCues);
  const { run: noJumpRun } = simulate(stage, []);
  const mashRun = simulatePredicate(stage, () => true);
  const rhythmRun = simulatePredicate(stage, r => r.tick > 0 && r.tick % 130 === 0);

  if (clearRun.outcome !== 'cleared') allCleared = false;
  if (!(survRun.outcome === 'failed' && survRun.cause === 'remaining' && survRun.remainingHp > 0)) {
    allSurvivalLeftDead = false;
  }

  const label = stage.index === 7 ? 'FINAL' : `ST${stage.index + 1}`;
  console.log(`[${label}] ${stage.name} | Dead:${stage.actors.length} | HP:${stage.totalHp} (${stage.actors.map(a => a.hp).join('・')})`);
  console.log(`  Active Clear (${baseCues.length} jumps): ${clearRun.outcome.toUpperCase()} | rem=${clearRun.remaining} (HP ${clearRun.remainingHp}/${clearRun.totalHp}) | ghost=${ghostEvents}/rec=${recoverEvents} | maxTickLoss=${maxSingleTickLossPerActor}`);
  if (clearRun.outcome === 'cleared') {
    const tol = measureTolerance(stage, baseCues);
    const minTol = Math.min(...tol.map(t => t.spanMs));
    console.log(`    Min window: ${minTol}ms | All windows: ${tol.map(t => `${t.sec}s:${t.spanMs}ms`).join(', ')}`);
  } else {
    console.log(`    FAIL: cause=${clearRun.cause} @ ${(clearRun.tick / 120).toFixed(2)}s`);
  }
  console.log(`  Survival-only (${survivalCues.length} jumps): ${survRun.outcome} (${survRun.cause ?? 'ok'}) | rem=${survRun.remaining} (HP ${survRun.remainingHp}/${survRun.totalHp}) @ ${(survRun.tick / 120).toFixed(2)}s`);
  console.log(`  No-jump: ${noJumpRun.outcome}(${noJumpRun.cause}@${(noJumpRun.tick / 120).toFixed(2)}s) | Mash: ${mashRun.outcome}(${mashRun.cause}@${(mashRun.tick / 120).toFixed(2)}s) | Rhythm: ${rhythmRun.outcome}(${rhythmRun.cause}@${(rhythmRun.tick / 120).toFixed(2)}s)`);
}

console.log('\n=== STAGE 1 Ver.4.0 DEEP GAMEPLAY PROOFS ===');
const st1 = STAGES[0];
const sim1 = secs => simulate(st1, secs.map(s => Math.round(s * PHYSICS.hz)));

// 1) Survival-only band sweep (0.12s .. 0.36s natural human lead)
let sweepAllFailedRemaining = true;
for (const lead of [0.12, 0.16, 0.20, 0.24, 0.28, 0.32, 0.36]) {
  const { run } = sim1([5.10 - lead, 16.05 - lead, 17.75 - Math.min(lead, 0.14), 19.95 - lead]);
  if (!(run.outcome === 'failed' && run.cause === 'remaining' && run.remainingHp > 0)) {
    sweepAllFailedRemaining = false;
  }
}
console.log(`1) ST1 Survival-only sweep (lead 0.12s..0.36s): allLeftPharaohAlive=${sweepAllFailedRemaining}`);

// 2) Early vs Late boulder split-fate (Beat 2 @ 5.10s)
{
  const early = sim1([4.72]);
  const late = sim1([4.94]);
  const eHits = early.run.log.hits.filter(h => h.tick < 720).map(h => h.actorName);
  const lHits = late.run.log.hits.filter(h => h.tick < 720).map(h => h.actorName);
  console.log(`2) ST1 Beat2 Boulder (5.10s) Split-Fate: Early(4.72s) hits=[${eHits.join(', ')}] (Pharaoh clears!) | Late(4.94s) hits=[${lHits.join(', ') || 'none'}]`);
}

// 3) Hold vs Jump collapsing floor + Pharaoh Ghost Recovery (Beat 3 @ 8.05s)
{
  const hold = sim1([4.94, 15.87, 17.65, 19.77, 21.85]);
  const jumpOver = sim1([4.94, 7.96, 15.87, 17.65, 19.77]);
  console.log(`3) ST1 Beat3 Collapse (8.05s): Hold -> ghost=${hold.ghostEvents}/rec=${hold.recoverEvents}, outcome=${hold.run.outcome} | JumpOver(7.96s) -> rem=${jumpOver.run.remaining} (HP ${jumpOver.run.remainingHp})`);
}

// 4) Veto dilemmas (Beat 4 High Arrow @ 11.00s & Beat 5 Spinning Blade @ 13.70s)
{
  const vArrow = sim1([4.94, 10.76]);
  const vBlade = sim1([4.94, 13.70]);
  console.log(`4) ST1 Vetoes: Beat4(10.76s) -> ${vArrow.run.outcome}(${vArrow.run.cause}@${(vArrow.run.tick / 120).toFixed(2)}s) | Beat5(13.70s) -> ${vBlade.run.outcome}(${vBlade.run.cause}@${(vBlade.run.tick / 120).toFixed(2)}s)`);
}

// 5) Multiple non-memorization winning routes
{
  const rA = sim1([2.20, 4.92, 15.87, 17.65, 19.77]);
  const rB = sim1([4.92, 15.87, 17.65, 19.77, 21.85]);
  const rC = sim1([4.92, 15.87, 17.65, 19.51]);
  const rD = sim1([2.20, 4.68, 7.96, 15.87, 17.65, 19.77, 21.85]);
  console.log(`5) ST1 Multi-Route Clears: A(open)=${rA.run.outcome} | B(close)=${rB.run.outcome} | C(earlyBoulderRoof)=${rC.run.outcome} | D(jumpCollapse+snipe)=${rD.run.outcome}`);
}

console.log(`\nSUMMARY: allCleared=${allCleared} | allSurvivalLeftDead=${allSurvivalLeftDead} | st1SweepSafe=${sweepAllFailedRemaining}`);
if (!allCleared || !sweepAllFailedRemaining) process.exitCode = 1;
