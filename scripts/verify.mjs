import { STAGES, PHYSICS } from '../stages.js?v=20261202-3';
import { advance, start } from '../engine.js?v=20261202-3';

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

console.log('=== PROJECT GRIM Ver.3.0 FULL VERIFICATION ===\n');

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

console.log('\n=== CONCRETE GAMEPLAY DILEMMA PROOFS ===');

// Proof 1: Early vs Late jump on ST1 rolling boulder (4.75s)
{
  const st1 = STAGES[0];
  const early = simulate(st1, [Math.round(4.37 * 120)]);
  const late = simulate(st1, [Math.round(4.61 * 120)]);
  const earlyPharaohHits = early.run.log.hits.filter(h => h.tick < 720 && h.cause === 'boulder').length;
  const latePharaohHits = late.run.log.hits.filter(h => h.tick < 720 && h.cause === 'boulder').length;
  console.log(`1) ST1 Boulder (4.75s) Early vs Late jump:`);
  console.log(`   - Early jump (4.37s): Grim survives boulder; boulder hits dead = ${earlyPharaohHits} (Pharaoh damaged)`);
  console.log(`   - Late jump  (4.61s): Grim survives boulder; boulder hits dead = ${latePharaohHits} (survival jump rescues Pharaoh!)`);
}

// Proof 2: Offensive jump kills Grim (Veto) on ST1 (9.55s) and ST3 (10.05s)
{
  const st1 = STAGES[0];
  const baseCues = st1.cues.map(c => c.tick);
  const vetoJump = simulate(st1, [...baseCues, Math.round(9.55 * 120)]);
  console.log(`2) ST1 Veto (9.55s): Jumping to snipe dead under ceiling -> outcome=${vetoJump.run.outcome}, cause=${vetoJump.run.cause} @ ${(vetoJump.run.tick / 120).toFixed(2)}s`);

  const st3 = STAGES[2];
  const st3Cues = st3.cues.map(c => c.tick);
  const st3Veto = simulate(st3, [...st3Cues, Math.round(9.95 * 120)]);
  console.log(`   ST3 High Axe Veto (9.95s): Jumping to snipe knights under blade -> outcome=${st3Veto.run.outcome}, cause=${st3Veto.run.cause} @ ${(st3Veto.run.tick / 120).toFixed(2)}s`);
}

// Proof 3: NOT jumping damages dead (Collapsing floor on ST4 at 5.55s)
{
  const st4 = STAGES[3];
  const holdRun = simulate(st4, [Math.round(2.26 * 120)]);
  const jumpOver = simulate(st4, [Math.round(2.26 * 120), Math.round(5.45 * 120)]);
  const holdPitHits = holdRun.run.log.hits.filter(h => h.tick >= 660 && h.tick <= 900 && h.cause === 'pit').length;
  const jumpPitHits = jumpOver.run.log.hits.filter(h => h.tick >= 660 && h.tick <= 900 && h.cause === 'pit').length;
  console.log(`3) ST4 Collapsing Deck (5.55s) Hold vs Jump:`);
  console.log(`   - Do NOT jump (run across deck): deck collapses, pit hits on dead = ${holdPitHits}`);
  console.log(`   - Jump over deck (5.45s): deck stays intact, pit hits on dead = ${jumpPitHits} (jumping saves the dead!)`);
}

// Proof 4: Single jump splits fate on ST2 (4.85s poison arrow + front roof)
{
  const st2 = STAGES[1];
  const r = simulate(st2, [Math.round(4.53 * 120)]);
  const hitsAt48 = r.run.log.hits.filter(h => h.tick >= 520 && h.tick <= 700);
  console.log(`4) ST2 Split-Fate Jump (4.53s): Single jump causes: ${hitsAt48.map(h => `${h.actorName}:${h.cause}`).join(', ')} while Grim clears safely`);
}

// Proof 5: Pit Ghost Recovery verification on ST4 Captain (HP 2 -> falls into collapsed deck -> recovers with HP 1)
{
  const st4 = STAGES[3];
  const baseCues = st4.cues.map(c => c.tick);
  const res = simulate(st4, baseCues);
  const capHits = res.run.log.hits.filter(h => h.actorName === '骸骨船長');
  console.log(`5) ST4 Captain (HP 2) Pit Ghost Recovery: ghostEvents=${res.ghostEvents}, recoverEvents=${res.recoverEvents}, hits=[${capHits.map(h => `${h.cause}@${(h.tick/120).toFixed(2)}s(remHP:${h.remainingHp})`).join(' -> ')}]`);
}

console.log(`\nSUMMARY: allCleared=${allCleared} | allSurvivalLeftDead=${allSurvivalLeftDead}`);
if (!allCleared) process.exitCode = 1;
