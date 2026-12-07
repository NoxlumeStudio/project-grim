// =============================================================================
// PROJECT GRIM Ver.9.2 — FINAL RELEASE CANDIDATE Animation & Particle VFX System
// Strictly visual presentation layer: NEVER alters physics, hitboxes, or timing.
// =============================================================================
import { PHYSICS } from './stages.js?v=20261210-1';

const MAX_PARTICLES = 195;

// Per-character archetype personality parameters (purely visual — identical physics!)
const PERSONALITY = {
  grim:     { strideAmp: 1.02, lean: 0.13, jumpTilt: -0.17, fallTilt: 0.12, bobAmp: 2.5, freq: 1.04, squash: 1.06 },
  crown:    { strideAmp: 0.94, lean: 0.11, jumpTilt: -0.13, fallTilt: 0.09, bobAmp: 2.2, freq: 0.96, squash: 0.98 },
  helm:     { strideAmp: 0.82, lean: 0.08, jumpTilt: -0.09, fallTilt: 0.08, bobAmp: 1.8, freq: 0.84, squash: 1.22 },
  pirate:   { strideAmp: 1.14, lean: 0.15, jumpTilt: -0.21, fallTilt: 0.15, bobAmp: 2.8, freq: 1.08, squash: 1.10 },
  horn:     { strideAmp: 1.18, lean: 0.18, jumpTilt: -0.19, fallTilt: 0.16, bobAmp: 3.0, freq: 1.12, squash: 1.14 },
  wrap:     { strideAmp: 0.90, lean: 0.08, jumpTilt: -0.12, fallTilt: 0.08, bobAmp: 3.4, freq: 0.90, squash: 0.96 },
  talisman: { strideAmp: 0.74, lean: 0.06, jumpTilt: -0.07, fallTilt: 0.05, bobAmp: 6.0, freq: 1.02, squash: 1.18 },
  hood:     { strideAmp: 0.78, lean: 0.10, jumpTilt: -0.14, fallTilt: 0.09, bobAmp: 3.0, freq: 0.78, squash: 0.90 },
  headless: { strideAmp: 1.04, lean: 0.14, jumpTilt: -0.17, fallTilt: 0.13, bobAmp: 2.8, freq: 1.02, squash: 1.08 },
  mask:     { strideAmp: 1.06, lean: 0.13, jumpTilt: -0.16, fallTilt: 0.12, bobAmp: 2.6, freq: 1.06, squash: 1.04 },
  bone:     { strideAmp: 1.10, lean: 0.14, jumpTilt: -0.18, fallTilt: 0.13, bobAmp: 2.8, freq: 1.10, squash: 1.06 },
};

const CAUSE_KIND = {
  boulder: 'squash', domino: 'squash', press: 'squash', hammer: 'squash', statue: 'squash', rock: 'squash',
  explosion: 'blast', barrelBomb: 'blast', cannonball: 'blast',
  arrow: 'pierce', poisonArrow: 'pierce', spear: 'pierce',
  axe: 'spin', blade: 'spin', gear: 'spin', pendulum: 'spin', boomerang: 'spin',
  snowball: 'ice', icicle: 'ice',
  fireball: 'fire', lavaBall: 'fire', flame: 'fire', lavaWave: 'fire', ember: 'fire', lightning: 'fire',
  pit: 'pit', collapse: 'pit', deck: 'pit', lava: 'pit',
  barrel: 'roll', ironBall: 'roll',
};

export function classifyCause(cause) {
  return CAUSE_KIND[cause] || 'pop';
}

/**
 * Computes purely visual procedural cartoon pose (squash & stretch, lean, bob,
 * secondary treasure-sack inertia, hurt recoil, zone posture) from physical body state.
 */
export function computeActorPose(body, stage, tick, time, scene = 'play') {
  const p = PERSONALITY[body.look] || PERSONALITY.bone;
  const speedRatio = Math.max(0.55, Math.min(1.45, (stage?.speed ?? 300) / 300));
  const zone = body.zoneEffect || null;
  const zoneSpeedMul =
    zone === 'quicksand' ? 0.68
    : zone === 'iceSlip' ? 1.24
    : zone === 'conveyor' ? (body.zoneDir > 0 ? 1.25 : 0.72)
    : zone === 'wind' ? 0.84
    : 1.0;

  // Celebration bounce on clear / ending screens
  if (body.isHero && (scene === 'cleared' || scene === 'ending')) {
    const hop = Math.abs(Math.sin(time * 7.2));
    const stretch = hop > 0.55 ? 0.08 : -0.07;
    return {
      state: hop > 0.25 ? 'jump' : 'clear',
      scaleX: 1 - stretch,
      scaleY: 1 + stretch,
      tilt: Math.sin(time * 7.2) * 0.08,
      bobY: -hop * 16,
      phase: time * 14,
      strideAmp: 0.7,
      bagLagX: -2,
      bagLagY: -hop * 4 + 2,
      bagTilt: -Math.sin(time * 7.2) * 0.16,
      hurtJolt: 0,
      isHurt: false,
    };
  }

  const isHurt = !body.isHero && tick < (body.hurtUntilTick ?? -999);
  const hurtAge = isHurt ? Math.max(0, 1 - ((body.hurtUntilTick - tick) / 28)) : 1;
  const hurtJolt = isHurt ? Math.sin(tick * 2.9) * (3.6 * (1 - hurtAge * 0.5)) : 0;

  // Landing squash + subtle elastic rebound (~135ms, purely visual — zero jump delay)
  const ticksSinceLand = Math.max(0, tick - (body.landed ?? -999));
  const landWindow = ticksSinceLand < 16 ? 1 - ticksSinceLand / 16 : 0;
  const landSquash = landWindow > 0 ? Math.sin(landWindow * Math.PI * 1.25) * 0.22 * p.squash : 0;

  // Jump takeoff stretch, apex poise & landing descent arc
  let scaleX = 1;
  let scaleY = 1;
  let tilt = p.lean * speedRatio * zoneSpeedMul;
  let bobY = 0;
  let state = 'run';

  const phase = time * 19.5 * p.freq * speedRatio * zoneSpeedMul + (body.gap ?? 0) * 0.045;

  if (!body.grounded) {
    const vy = body.vy ?? 0;
    if (vy > 235) {
      // Crisp immediate launch stretch (first ~155ms of jump / spring / geyser)
      const launchAmt = Math.min(1, (vy - 235) / 205);
      scaleX = 1 - 0.16 * launchAmt * p.squash;
      scaleY = 1 + 0.22 * launchAmt * p.squash;
      tilt = p.jumpTilt - 0.07 * launchAmt;
      state = 'jump';
    } else if (Math.abs(vy) <= 135) {
      // Comical cartoon apex hang-time poise (slight horizontal float spread)
      const apexAmt = 1 - Math.abs(vy) / 135;
      scaleX = 1 + 0.08 * apexAmt;
      scaleY = 1 - 0.06 * apexAmt;
      tilt = (vy >= 0 ? -0.04 : 0.05) * (1 - apexAmt * 0.5);
      state = 'jump';
    } else if (vy < -135) {
      // Dynamic downward stretch & forward anticipation toward landing
      const fallAmt = Math.min(1, (-vy - 135) / 340);
      scaleX = 1 - 0.11 * fallAmt * p.squash;
      scaleY = 1 + 0.14 * fallAmt * p.squash;
      tilt = p.fallTilt + 0.07 * fallAmt;
      state = 'fall';
    } else {
      state = 'jump';
      tilt = p.jumpTilt * 0.65;
    }
  } else {
    // Grounded stride bob + comic footfall micro-squash
    const footPulse = Math.abs(Math.sin(phase));
    bobY = -footPulse * p.bobAmp;
    const microSquash = (1 - footPulse) * 0.042;
    scaleX = 1 + landSquash + microSquash;
    scaleY = 1 - landSquash * 0.90 - microSquash;
    if (landWindow > 0.35) state = 'land';
    if (zone === 'iceSlip') {
      tilt += 0.10;
      bobY *= 0.35;
    } else if (zone === 'quicksand') {
      tilt += Math.sin(phase * 1.4) * 0.07;
      bobY = 3.5 + Math.sin(phase) * 1.0;
    } else if (zone === 'conveyor' && body.zoneDir > 0) {
      tilt += 0.09;
    } else if (zone === 'conveyor' && body.zoneDir < 0) {
      tilt -= 0.06;
    }
  }

  // Headwind pushes upper body back slightly
  if (zone === 'wind') {
    tilt -= 0.11 + Math.sin(time * 22) * 0.03;
  }

  // Pharaoh extra furious bob, Mummy wild lunge, King imposing steadiness
  if (body.id === 'pharaoh') {
    tilt += Math.sin(time * 24) * 0.05;
  } else if (body.id === 'mummy') {
    tilt += 0.04 + Math.sin(time * 18) * 0.035;
  } else if (body.id === 'king') {
    bobY *= 0.72;
  }

  // Hurt recoil tilt & compression
  if (isHurt) {
    const recoil = 1 - hurtAge;
    tilt -= 0.27 * recoil;
    scaleX *= 1 + 0.18 * recoil;
    scaleY *= 1 - 0.15 * recoil;
    state = 'hurt';
  }

  // Secondary motion for Grim's enlarged heavy treasure sack (tethered cleanly to shoulder knot!)
  let bagLagX = 0;
  let bagLagY = 0;
  let bagTilt = 0;
  if (body.isHero) {
    const delayedPhase = phase - 0.85;
    if (body.grounded) {
      bagLagY = Math.sin(delayedPhase * 2) * 2.6 + Math.max(0, landSquash) * 14;
      bagLagX = zone === 'iceSlip' || (zone === 'conveyor' && body.zoneDir > 0) ? -3.6 : zone === 'wind' ? -4.2 : -1.0;
      bagTilt = Math.sin(delayedPhase) * 0.11 - (zone === 'wind' ? 0.18 : 0) - (zone === 'iceSlip' ? 0.14 : 0);
    } else {
      // Drags downward on takeoff, lifts playfully behind Grim on descent without detaching
      const vyNorm = Math.max(-1, Math.min(1, (body.vy ?? 0) / PHYSICS.impulse));
      bagLagY = vyNorm * 4.8;
      bagLagX = -1.8;
      bagTilt = -vyNorm * 0.24;
    }
  }

  return {
    state,
    scaleX,
    scaleY,
    tilt,
    bobY,
    phase,
    strideAmp: p.strideAmp * (zone === 'iceSlip' ? 0.45 : 1),
    bagLagX,
    bagLagY,
    bagTilt,
    hurtJolt,
    isHurt,
  };
}

// =============================================================================
// Unified Lightweight Particle Pool
// =============================================================================
export class VfxSystem {
  particles = [];
  ambientAccum = 0;
  runDustAccum = 0;
  clearSparkleAccum = 0;

  clear() {
    this.particles.length = 0;
    this.ambientAccum = 0;
    this.runDustAccum = 0;
    this.clearSparkleAccum = 0;
  }

  add(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      // Evict oldest ambient particle first, else oldest particle
      const idx = this.particles.findIndex(x => x.ambient);
      this.particles.splice(idx >= 0 ? idx : 0, 1);
    }
    this.particles.push({
      age: 0,
      life: 0.5,
      vx: 0,
      vy: 0,
      gravity: 0,
      drag: 0.98,
      rot: 0,
      vrot: 0,
      size: 4,
      endSize: 0.6,
      alpha: 0.9,
      color: '#ffe4b0',
      stroke: null,
      shape: 'circle',
      screenSpace: false,
      ambient: false,
      ...p,
    });
  }

  emitJump(actor, theme, isSpring = false, isGeyser = false) {
    const count = actor.isHero ? (isSpring || isGeyser ? 10 : 7) : 4;
    const baseCol = isGeyser ? '#b8f4ff' : isSpring ? '#d8b4ff' : theme === 'ice' ? '#dff8ff' : theme === 'lava' ? '#ffb37b' : '#f0d8b2';
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      this.add({
        x: actor.x + (Math.random() - 0.5) * 18,
        y: actor.y + 2,
        vx: dir * (32 + Math.random() * 78) - (actor.isHero ? 38 : 22),
        vy: (isSpring || isGeyser ? 102 : 48) + Math.random() * 68,
        gravity: isGeyser ? -40 : 215,
        size: (actor.isHero ? 5.2 : 3.9) + Math.random() * 2.4,
        endSize: 0.6,
        life: 0.25 + Math.random() * 0.14,
        color: baseCol,
        shape: isGeyser ? 'circle' : 'smoke',
        alpha: actor.isHero ? 0.85 : 0.62,
      });
    }
  }

  emitLand(actor, theme) {
    const col = theme === 'ice' ? '#d8f6ff' : theme === 'jungle' ? '#9cb376' : theme === 'wreck' ? '#c8a982' : '#e8cda4';
    const count = actor.isHero ? 8 : 4;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.add({
        x: actor.x + side * (5 + Math.random() * 8),
        y: actor.y + 2,
        vx: side * (56 + Math.random() * 85),
        vy: 34 + Math.random() * 56,
        gravity: 280,
        size: 4.5 + Math.random() * 2.6,
        endSize: 0.6,
        life: 0.23 + Math.random() * 0.14,
        color: col,
        shape: theme === 'ice' ? 'shard' : 'smoke',
        alpha: actor.isHero ? 0.82 : 0.54,
      });
    }
  }

  emitDamage(actor, cause) {
    const kind = classifyCause(cause);
    const col = kind === 'ice' ? '#b8f2ff' : kind === 'fire' ? '#ff9d47' : '#ffe885';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 84 + Math.random() * 124;
      this.add({
        x: actor.x,
        y: actor.y + 28,
        vx: Math.cos(a) * spd - 35,
        vy: Math.sin(a) * spd + 48,
        gravity: 340,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        size: 4.6 + Math.random() * 2.8,
        life: 0.30 + Math.random() * 0.16,
        color: i % 2 ? col : '#fff6d8',
        stroke: '#1b0f1e',
        shape: i % 3 === 0 ? 'star' : kind === 'ice' ? 'shard' : 'spark',
      });
    }
  }

  emitDefeat(actor, cause) {
    const kind = classifyCause(cause);
    const x = actor.x;
    const y = actor.y + 20;

    if (kind === 'squash' || kind === 'roll') {
      // Heavy stone/wood rubble + dizzy stars!
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI;
        const spd = 70 + Math.random() * 160;
        this.add({
          x: x + (Math.random() - 0.5) * 16,
          y: y - 8,
          vx: Math.cos(a) * spd * (Math.random() < 0.5 ? -1 : 1),
          vy: 85 + Math.random() * 155,
          gravity: 560,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 16,
          size: 4.5 + Math.random() * 3.5,
          life: 0.42 + Math.random() * 0.22,
          color: i % 3 === 0 ? '#ffe588' : cause === 'barrel' ? '#c98852' : '#c4b19d',
          stroke: '#1b111c',
          shape: i % 3 === 0 ? 'star' : cause === 'barrel' ? 'wood' : 'stone',
        });
      }
    } else if (kind === 'ice') {
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 170;
        this.add({
          x, y,
          vx: Math.cos(a) * spd - 40,
          vy: Math.sin(a) * spd + 75,
          gravity: 420,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 18,
          size: 5 + Math.random() * 3.5,
          life: 0.42 + Math.random() * 0.24,
          color: i % 2 ? '#c2f4ff' : '#ffffff',
          stroke: '#163554',
          shape: i % 3 === 0 ? 'smoke' : 'shard',
        });
      }
    } else if (kind === 'fire' || kind === 'blast') {
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 175;
        this.add({
          x, y,
          vx: Math.cos(a) * spd - 30,
          vy: Math.sin(a) * spd + 95,
          gravity: i % 2 ? -55 : 240,
          size: i % 2 ? 7 + Math.random() * 5 : 4 + Math.random() * 3,
          endSize: i % 2 ? 12 : 0.8,
          life: 0.36 + Math.random() * 0.24,
          color: i % 3 === 0 ? '#3a2c38' : i % 2 ? '#ff8438' : '#fff099',
          shape: i % 3 === 0 ? 'smoke' : 'flame',
          alpha: 0.88,
        });
      }
    } else if (kind === 'pit') {
      // Comic dust ring at pit mouth + flailing stars
      for (let i = 0; i < 8; i++) {
        this.add({
          x: x + (Math.random() - 0.5) * 20,
          y: Math.max(4, y),
          vx: (Math.random() - 0.5) * 90,
          vy: 60 + Math.random() * 110,
          gravity: 300,
          size: 4.5 + Math.random() * 2.5,
          life: 0.38 + Math.random() * 0.18,
          color: i % 2 ? '#ffe98a' : '#e6cfa8',
          stroke: '#1a0e1b',
          shape: i % 2 ? 'star' : 'smoke',
        });
      }
    } else {
      // Arrow / axe / gear / boomerang / skull / creature comic pop!
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 85 + Math.random() * 145;
        this.add({
          x, y,
          vx: Math.cos(a) * spd - 55,
          vy: Math.sin(a) * spd + 65,
          gravity: 320,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 16,
          size: 4.5 + Math.random() * 3,
          life: 0.38 + Math.random() * 0.20,
          color: i % 3 === 0 ? '#ffe878' : i % 2 ? (actor.color || '#f5e2c4') : '#ffffff',
          stroke: '#1a0e1b',
          shape: i % 2 === 0 ? 'star' : 'spark',
        });
      }
    }
  }

  emitExplosion(x, y, radius = 78, isChain = false) {
    const count = isChain ? 22 : 16;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = (radius * 1.4) + Math.random() * 170;
      const isSmoke = i % 3 === 0;
      const isWood = i % 4 === 1;
      this.add({
        x: x + Math.cos(a) * 10,
        y: y + Math.sin(a) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + (isSmoke ? 45 : 85),
        gravity: isSmoke ? -45 : isWood ? 520 : 210,
        drag: isSmoke ? 0.94 : 0.97,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 18,
        size: isSmoke ? 9 + Math.random() * 7 : isWood ? 6 + Math.random() * 4 : 4 + Math.random() * 3.5,
        endSize: isSmoke ? 16 : 0.8,
        life: isSmoke ? 0.48 + Math.random() * 0.24 : 0.34 + Math.random() * 0.22,
        color: isSmoke ? '#3b2c3a' : isWood ? '#c98850' : i % 2 ? '#ff7d38' : '#fff39e',
        stroke: isWood ? '#1c0f12' : null,
        shape: isSmoke ? 'smoke' : isWood ? 'wood' : 'spark',
        alpha: isSmoke ? 0.72 : 0.95,
      });
    }
  }

  emitCollapse(col) {
    const cx = (col.x + col.end) / 2;
    const w = col.end - col.x;
    const isIce = col.style === 'ice';
    const isWood = col.style === 'deck' || col.style === 'bridge';
    const shape = isIce ? 'shard' : isWood ? 'wood' : 'stone';
    const colA = isIce ? '#b8f2ff' : isWood ? '#c98c57' : '#b8a28e';
    const colB = isIce ? '#e8fbff' : isWood ? '#8f5634' : '#786862';
    for (let i = 0; i < 12; i++) {
      this.add({
        x: cx + (Math.random() - 0.5) * w * 0.9,
        y: (col.level ?? 0) + 4,
        vx: (Math.random() - 0.5) * 110,
        vy: 35 + Math.random() * 110,
        gravity: 640,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        size: 5 + Math.random() * 4,
        endSize: 2.5,
        life: 0.44 + Math.random() * 0.26,
        color: i % 2 ? colA : colB,
        stroke: '#19101c',
        shape,
      });
    }
  }

  emitDomino(dom) {
    for (let i = 0; i < 10; i++) {
      this.add({
        x: dom.x + dom.width / 2 + (Math.random() - 0.5) * 18,
        y: (dom.level ?? 0) + 12 + Math.random() * (dom.height * 0.6),
        vx: (dom.dir ?? -1) * (45 + Math.random() * 95),
        vy: 45 + Math.random() * 105,
        gravity: 540,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 14,
        size: 4.5 + Math.random() * 3.5,
        endSize: 1.5,
        life: 0.42 + Math.random() * 0.20,
        color: i % 3 === 0 ? '#e3c8a4' : '#9c8b82',
        stroke: '#1c1220',
        shape: i % 3 === 0 ? 'smoke' : 'stone',
      });
    }
  }

  emitSwitch(sw) {
    const cx = sw.x + sw.width / 2;
    const cy = (sw.level ?? 0) + 8;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.15 + 0.7 * (i / 7));
      this.add({
        x: cx + (Math.random() - 0.5) * 20,
        y: cy,
        vx: Math.cos(a) * (65 + Math.random() * 65),
        vy: Math.sin(a) * (80 + Math.random() * 75),
        gravity: 260,
        size: 3.5 + Math.random() * 2.5,
        life: 0.28 + Math.random() * 0.14,
        color: sw.danger ? '#ff8b78' : '#7dffe9',
        shape: 'treasure',
      });
    }
  }

  step(dt, stage, run, scene, viewW, viewH) {
    const clampedDt = Math.min(0.05, Math.max(0, dt));

    // Update existing particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += clampedDt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * clampedDt;
      const d = Math.pow(p.drag, clampedDt * 60);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.rot += p.vrot * clampedDt;
    }

    if (!stage) return;

    // Celebratory treasure sparkles on cleared / ending / title screens!
    if (scene === 'cleared' || scene === 'ending' || scene === 'title') {
      this.clearSparkleAccum += clampedDt;
      const interval = scene === 'title' ? 0.18 : 0.08;
      while (this.clearSparkleAccum >= interval) {
        this.clearSparkleAccum -= interval;
        this.add({
          x: scene === 'title' ? 720 + Math.random() * 340 : 120 + Math.random() * (viewW - 240),
          y: scene === 'title' ? 110 + Math.random() * 260 : 90 + Math.random() * 260,
          vx: (Math.random() - 0.5) * 28,
          vy: 24 + Math.random() * 44,
          gravity: -12,
          size: 4 + Math.random() * 4.5,
          endSize: 0.4,
          life: 0.75 + Math.random() * 0.45,
          color: Math.random() < 0.65 ? '#ffe788' : '#fff9dc',
          shape: 'treasure',
          screenSpace: true,
          ambient: true,
          alpha: 0.85,
        });
      }
    }

    // Play-mode continuous running dust & per-stage ambient atmosphere
    if (scene !== 'play' || !run) return;

    const camera = (run.hero?.x ?? 0) - stage.lane;
    const theme = stage.theme;

    // Grim grounded footfall dust / ice glints / sand kicks + rolling heavy trap dust puffs
    if (run.hero?.alive && run.hero.grounded) {
      this.runDustAccum += clampedDt;
      const stepInt = run.hero.zoneEffect === 'iceSlip' ? 0.075 : run.hero.zoneEffect === 'quicksand' ? 0.095 : 0.11;
      if (this.runDustAccum >= stepInt) {
        this.runDustAccum = 0;
        const z = run.hero.zoneEffect;
        this.add({
          x: run.hero.x - 12,
          y: run.hero.y + 2,
          vx: -72 - Math.random() * 58,
          vy: (z === 'quicksand' ? 48 : 25) + Math.random() * 36,
          gravity: z === 'iceSlip' ? 90 : 210,
          size: z === 'iceSlip' ? 3.8 : 4.4 + Math.random() * 2.2,
          endSize: 0.7,
          life: 0.24 + Math.random() * 0.10,
          color: z === 'iceSlip' ? '#d4f8ff' : z === 'quicksand' ? '#e8be68' : theme === 'lava' ? '#ffae78' : '#edd6b2',
          shape: z === 'iceSlip' ? 'shard' : 'smoke',
          alpha: 0.58,
          ambient: true,
        });
        // Rolling boulder / barrel / snowball ground-rumble dust trail (Sec. 10)
        for (const proj of run.projectiles ?? []) {
          if (!proj.active || proj.motion !== 'roller') continue;
          if (proj.x < camera - 40 || proj.x > camera + viewW + 40) continue;
          const isSnow = proj.style === 'snowball';
          this.add({
            x: proj.x + proj.width * 0.75,
            y: proj.y + 3,
            vx: 38 + Math.random() * 44,
            vy: 28 + Math.random() * 40,
            gravity: 190,
            size: (isSnow ? 4.4 : 5.0) + Math.random() * 2.4,
            endSize: 0.8,
            life: 0.24 + Math.random() * 0.12,
            color: isSnow ? '#d8f4ff' : proj.style === 'barrel' ? '#d6b084' : '#e0c49a',
            shape: isSnow ? 'shard' : 'smoke',
            alpha: 0.56,
            ambient: true,
          });
        }
      }
    }

    // Stage-distinct environmental atmosphere (Sec. 32-39, restrained when frontDangerUrgent!)
    this.ambientAccum += clampedDt;
    const ambRate = run.frontDangerUrgent ? 0.24 : theme === 'ice' ? 0.07 : theme === 'lava' || theme === 'vault' ? 0.10 : 0.13;
    while (this.ambientAccum >= ambRate) {
      this.ambientAccum -= ambRate;
      const wx = camera + Math.random() * (viewW + 120);
      if (theme === 'tomb') {
        // Dry sand motes + rare gold relic sparkle
        const gold = Math.random() < 0.22;
        this.add({
          x: wx, y: 24 + Math.random() * 280,
          vx: -48 - Math.random() * 35, vy: gold ? 12 : -10 + Math.random() * 18,
          size: gold ? 3.5 : 2.1, endSize: 0.5, life: 1.0 + Math.random() * 0.6,
          color: gold ? '#ffe285' : '#e6c68f', shape: gold ? 'treasure' : 'circle',
          alpha: gold ? 0.62 : 0.34, ambient: true,
        });
      } else if (theme === 'jungle') {
        // Drifting jungle leaf or firefly speck
        const leaf = Math.random() < 0.58;
        this.add({
          x: wx, y: leaf ? 240 + Math.random() * 130 : 40 + Math.random() * 220,
          vx: -55 - Math.random() * 45, vy: leaf ? -32 - Math.random() * 22 : (Math.random() - 0.5) * 26,
          rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 5,
          size: leaf ? 4.8 : 2.2, endSize: leaf ? 3.8 : 0.8, life: 1.3 + Math.random() * 0.7,
          color: leaf ? '#82c868' : '#eaff99', shape: leaf ? 'leaf' : 'circle',
          alpha: leaf ? 0.55 : 0.65, ambient: true,
        });
      } else if (theme === 'crypt') {
        // Cold drifting crypt dust
        this.add({
          x: wx, y: 30 + Math.random() * 310,
          vx: -25 - Math.random() * 30, vy: -8 + Math.random() * 18,
          size: 2.2 + Math.random() * 1.4, life: 1.2 + Math.random() * 0.6,
          color: Math.random() < 0.25 ? '#d9b0ff' : '#c6bed6', shape: 'circle',
          alpha: 0.32, ambient: true,
        });
      } else if (theme === 'wreck') {
        // Sea mist & light ocean spray
        const spray = Math.random() < 0.5;
        this.add({
          x: wx, y: spray ? 10 + Math.random() * 50 : 60 + Math.random() * 240,
          vx: -70 - Math.random() * 50, vy: spray ? 35 + Math.random() * 40 : 6,
          gravity: spray ? 160 : 0,
          size: spray ? 2.6 : 12, endSize: spray ? 0.6 : 18, life: spray ? 0.65 : 1.1,
          color: spray ? '#d9f2ff' : '#9cc2d4', shape: spray ? 'circle' : 'smoke',
          alpha: spray ? 0.45 : 0.14, ambient: true,
        });
      } else if (theme === 'palace') {
        // Golden imperial incense motes
        this.add({
          x: wx, y: 20 + Math.random() * 290,
          vx: -30 - Math.random() * 28, vy: 18 + Math.random() * 22,
          size: 3.0 + Math.random() * 1.8, life: 1.1 + Math.random() * 0.6,
          color: Math.random() < 0.6 ? '#ffd884' : '#fff0c2', shape: 'treasure',
          alpha: 0.46, ambient: true,
        });
      } else if (theme === 'ice') {
        // Crisp restrained snowfall (low opacity & tiny so bold-outlined snowballs/icicles pop 100%!)
        this.add({
          x: wx, y: 290 + Math.random() * 110,
          vx: -75 - Math.random() * 60, vy: -62 - Math.random() * 48,
          size: 1.9 + Math.random() * 1.4, endSize: 1.2, life: 1.2 + Math.random() * 0.5,
          color: '#d9f4ff', shape: 'circle',
          alpha: 0.38, ambient: true,
        });
      } else if (theme === 'lava') {
        // Rising volcanic ash & dim background sparks (distinctly smaller/softer than lethal fireballs!)
        const ember = Math.random() < 0.55;
        this.add({
          x: wx, y: 10 + Math.random() * 180,
          vx: -40 - Math.random() * 35, vy: 45 + Math.random() * 55,
          size: ember ? 2.3 : 3.2, endSize: 0.5, life: 0.9 + Math.random() * 0.6,
          color: ember ? '#ff9d52' : '#735a66', shape: 'circle',
          alpha: ember ? 0.52 : 0.30, ambient: true,
        });
      } else {
        // FINAL VAULT: golden treasure glints + royal curse motes (sharper focus as remaining <= 2!)
        const curse = run.remaining > 0 && Math.random() < (run.remaining <= 2 ? 0.55 : 0.38);
        this.add({
          x: wx, y: 20 + Math.random() * 310,
          vx: -42 - Math.random() * 38, vy: 14 + Math.random() * 32,
          size: curse ? 3.4 : 4.2, endSize: 0.5, life: 0.95 + Math.random() * 0.5,
          color: curse ? '#cfa1ff' : '#ffe482', shape: curse ? 'circle' : 'treasure',
          alpha: curse ? 0.48 : 0.58, ambient: true,
        });
      }
    }
  }

  draw(ctx, camera, floorY, viewW, frontDangerUrgent = false) {
    if (!this.particles.length) return;
    ctx.save();
    for (const p of this.particles) {
      const t = Math.min(1, p.age / p.life);
      const sx = p.screenSpace ? p.x : p.x - camera;
      const sy = p.screenSpace ? p.y : floorY - p.y;
      if (sx < -40 || sx > viewW + 40) continue;

      const size = p.size + (p.endSize - p.size) * t;
      if (size <= 0.25) continue;
      let alpha = p.alpha * (t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86));
      if (frontDangerUrgent && p.ambient) alpha *= 0.45;
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, sy);
      if (p.rot) ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      switch (p.shape) {
        case 'stone':
          ctx.beginPath();
          ctx.moveTo(-size, -size * 0.4);
          ctx.lineTo(-size * 0.2, -size);
          ctx.lineTo(size * 0.9, -size * 0.3);
          ctx.lineTo(size * 0.6, size * 0.85);
          ctx.lineTo(-size * 0.7, size * 0.7);
          ctx.closePath();
          ctx.fill();
          if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
          break;
        case 'wood':
          ctx.fillRect(-size * 1.1, -size * 0.35, size * 2.2, size * 0.7);
          if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = 1.2; ctx.strokeRect(-size * 1.1, -size * 0.35, size * 2.2, size * 0.7); }
          break;
        case 'shard':
          ctx.beginPath();
          ctx.moveTo(0, -size * 1.25);
          ctx.lineTo(size * 0.65, 0);
          ctx.lineTo(0, size * 1.15);
          ctx.lineTo(-size * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
          break;
        case 'leaf':
          ctx.beginPath();
          ctx.ellipse(0, 0, size * 1.2, size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'star':
        case 'treasure':
          ctx.beginPath();
          ctx.moveTo(0, -size * 1.35);
          ctx.lineTo(size * 0.38, -size * 0.38);
          ctx.lineTo(size * 1.35, 0);
          ctx.lineTo(size * 0.38, size * 0.38);
          ctx.lineTo(0, size * 1.35);
          ctx.lineTo(-size * 0.38, size * 0.38);
          ctx.lineTo(-size * 1.35, 0);
          ctx.lineTo(-size * 0.38, -size * 0.38);
          ctx.closePath();
          ctx.fill();
          if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
          break;
        case 'spark':
          ctx.fillRect(-size * 1.2, -size * 0.3, size * 2.4, size * 0.6);
          break;
        case 'flame':
          ctx.beginPath();
          ctx.moveTo(0, -size * 1.35);
          ctx.quadraticCurveTo(size * 0.9, 0, 0, size * 0.9);
          ctx.quadraticCurveTo(-size * 0.9, 0, 0, -size * 1.35);
          ctx.fill();
          break;
        default: // circle / smoke
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
