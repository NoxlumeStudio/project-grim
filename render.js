import { PHYSICS } from './stages.js?v=20261210-1';
import { trapState, spawnerTelegraph, groundAt, seesawHeightAt, geyserState, dominoBox } from './engine.js?v=20261210-1';
import {
  assets,
  VISUAL_SCALE,
  getActorVisualScale,
  getActorHeadOffset,
  isLeaderActor,
  getLoadedImage,
  normalizeEntry,
  resolvePanelAsset,
  paintAsset,
  resolveActorAsset,
  resolveTrapAsset,
  resolveSpawnerDecorAsset,
  resolveTerrainAsset,
  paintTiledLayer,
  paintTiledStrip,
  paintThreeSlice,
  paintVerticalTiled,
} from './assets.js?v=20261210-1';
import { computeActorPose, classifyCause } from './vfx.js?v=20261210-1';

export const VIEW = { width: 1120, height: 520, floor: 400 };
const { width: W, height: H, floor: F } = VIEW;
const ROTATING_PROJECTILES = new Set([
  'boulder',
  'rock',
  'barrel',
  'snowball',
  'ironBall',
  'cannonball',
  'skull',
  'boomerang',
  'axe',
]);
const SLENDER_PROJECTILES = new Set(['arrow', 'arrowRain', 'poisonArrow', 'spear']);
const ROLLING_PROJECTILES = new Set(['boulder', 'rock', 'barrel', 'snowball', 'ironBall', 'skull', 'lavaBall']);

function getProjectileDrawBox(p, x, y, w, h, projAsset = null) {
  const cx = x + w / 2;
  let cy = y + h / 2;
  let drawW = w;
  let drawH = h;
  const ov = VISUAL_SCALE.projectiles.overrides[p.style];

  if (SLENDER_PROJECTILES.has(p.style)) {
    const cfg = (ov && typeof ov === 'object') ? ov : VISUAL_SCALE.projectiles.slender;
    const isDrop = p.motion === 'drop';
    const img = projAsset ? getLoadedImage(projAsset.src) : null;
    const imgAspect = img
      ? (img.naturalWidth / Math.max(1, projAsset.frames ?? 1)) / Math.max(1, img.naturalHeight)
      : 2.5;
    if (isDrop) {
      drawH = h * cfg.w;
      drawW = Math.min(cfg.maxH, Math.max(w * cfg.h, drawH / Math.max(1.2, imgAspect)));
    } else {
      drawW = w * cfg.w;
      drawH = Math.min(cfg.maxH, Math.max(h * cfg.h, drawW / Math.max(1.2, imgAspect)));
    }
  } else if (ROLLING_PROJECTILES.has(p.style)) {
    const s = typeof ov === 'number' ? ov : VISUAL_SCALE.projectiles.rolling;
    drawW = w * s;
    drawH = h * s;
    if (p.motion === 'roller') {
      // Keep enlarged rolling hazards grounded cleanly on the floor surface
      cy -= (drawH - h) * 0.44;
    }
  } else {
    const s = typeof ov === 'number' ? ov : VISUAL_SCALE.projectiles.flying;
    drawW = w * s;
    drawH = h * s;
  }

  return { cx, cy, drawW, drawH, drawX: cx - drawW / 2, drawY: cy - drawH / 2 };
}

function polygon(ctx, color, points, stroke = null, lineWidth = 2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function circle(ctx, color, x, y, radius, stroke = null, lineWidth = 2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function arch(ctx, color, x, y, w, depth) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + depth);
  ctx.lineTo(x, y + w * 0.65);
  ctx.quadraticCurveTo(x, y + w * 0.24, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y + w * 0.24, x + w, y + w * 0.65);
  ctx.lineTo(x + w, y + depth);
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.42);
  ctx.bezierCurveTo(-s * 0.65, -s * 0.05, -s * 0.62, -s * 0.68, 0, -s * 0.25);
  ctx.bezierCurveTo(s * 0.62, -s * 0.68, s * 0.65, -s * 0.05, 0, s * 0.42);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff536e' : '#1b1422cc';
  ctx.fill();
  ctx.strokeStyle = filled ? '#1b0e18' : '#856e80';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (filled) {
    circle(ctx, '#ffd0d8', -s * 0.2, -s * 0.22, s * 0.12);
  }
  ctx.restore();
}

function backdrop(ctx, stage, camera, time, cover) {
  const [dark, base, gold, stone] = stage.color;
  const light = ctx.createLinearGradient(0, 0, 0, H);
  light.addColorStop(0, dark);
  light.addColorStop(0.63, base);
  light.addColorStop(1, dark);
  box(ctx, light, 0, 0, W, H);

  // Gentle ship sway on Stage 4 wreck backdrop ONLY (zero impact on ground/hitboxes!)
  const shipSwayY = stage.theme === 'wreck' ? Math.sin(time * 1.45) * 2.4 : 0;

  // Drop-in formal background support (supports multi-layer { far, mid, near } OR single entry)
  const bgSlot = assets.backgrounds[stage.theme];
  if (bgSlot) {
    const singleBg = normalizeEntry(bgSlot);
    let drawnFormalBg = false;
    if (singleBg && paintTiledLayer(ctx, singleBg, camera, 0.28, W, H, F, time, { offsetY: shipSwayY })) {
      drawnFormalBg = true;
    } else if (bgSlot.far || bgSlot.mid || bgSlot.near) {
      if (bgSlot.far) drawnFormalBg = paintTiledLayer(ctx, bgSlot.far, camera, 0.12, W, H, F, time, { offsetY: shipSwayY * 0.45 }) || drawnFormalBg;
      if (bgSlot.mid) drawnFormalBg = paintTiledLayer(ctx, bgSlot.mid, camera, 0.34, W, H, F, time, { offsetY: shipSwayY * 0.85 }) || drawnFormalBg;
      if (bgSlot.near) drawnFormalBg = paintTiledLayer(ctx, bgSlot.near, camera, 0.62, W, H, F, time, { offsetY: shipSwayY, alpha: cover ? 1 : VISUAL_SCALE.backdrop.nearAlpha }) || drawnFormalBg;
    }
    if (drawnFormalBg) {
      // Subtle atmospheric separation veil across the active play corridor so characters & traps pop forward
      if (!cover && VISUAL_SCALE.backdrop.playVeilAlpha > 0) {
        const veil = ctx.createLinearGradient(0, 110, 0, F);
        veil.addColorStop(0, 'rgba(12, 8, 22, 0)');
        veil.addColorStop(0.55, `rgba(12, 8, 22, ${(VISUAL_SCALE.backdrop.playVeilAlpha * 0.72).toFixed(3)})`);
        veil.addColorStop(0.88, `rgba(12, 8, 22, ${VISUAL_SCALE.backdrop.playVeilAlpha.toFixed(3)})`);
        veil.addColorStop(1, 'rgba(12, 8, 22, 0.08)');
        box(ctx, veil, 0, 110, W, F - 110);
      }
      return;
    }
  }

  ctx.save();
  if (shipSwayY) ctx.translate(0, shipSwayY);

  // Atmospheric radial light source
  const glow = ctx.createRadialGradient(W * 0.71, 220, 0, W * 0.71, 220, 510);
  glow.addColorStop(0, gold + '54');
  glow.addColorStop(0.56, gold + '14');
  glow.addColorStop(1, dark + '00');
  box(ctx, glow, 0, 0, W, H);

  // Stage-distinct far-sky atmosphere (low contrast so hazards pop cleanly)
  if (stage.theme === 'ice') {
    const aurora = ctx.createLinearGradient(0, 26, W, 165);
    aurora.addColorStop(0, 'rgba(116, 240, 255, 0.04)');
    aurora.addColorStop(0.35, `rgba(130, 255, 224, ${0.12 + Math.sin(time * 1.3) * 0.04})`);
    aurora.addColorStop(0.68, `rgba(170, 146, 255, ${0.11 + Math.cos(time * 1.1) * 0.04})`);
    aurora.addColorStop(1, 'rgba(116, 240, 255, 0.03)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, 48);
    for (let ax = 0; ax <= W; ax += 112) {
      ctx.lineTo(ax, 58 + Math.sin(time * 0.9 + ax * 0.008) * 18);
    }
    ctx.lineTo(W, 165);
    ctx.lineTo(0, 165);
    ctx.closePath();
    ctx.fill();
  } else if (stage.theme === 'lava') {
    // Faint distant magma glow at far-wall base (clearly dimmer than active traps)
    const magma = ctx.createLinearGradient(0, F - 125, 0, F);
    magma.addColorStop(0, 'rgba(255, 96, 48, 0)');
    magma.addColorStop(1, `rgba(255, 96, 48, ${0.16 + Math.sin(time * 2.8) * 0.04})`);
    box(ctx, magma, 0, F - 125, W, 125);
  } else if (stage.theme === 'jungle') {
    // Diagonal sunlit canopy shafts
    ctx.save();
    for (let s = 0; s < 4; s++) {
      const sx = ((s * 320 - camera * 0.10) % (W + 260) + (W + 260)) % (W + 260) - 120;
      polygon(ctx, 'rgba(232, 244, 165, 0.055)', [[sx, 0], [sx + 78, 0], [sx - 24, F], [sx - 104, F]]);
    }
    ctx.restore();
  }

  // Layer 1 (Far, 0.12x): distant arches & silhouettes
  const farShift = ((camera * 0.12) % 226 + 226) % 226;
  for (let i = -1; i < 8; i++) {
    const x = i * 226 - farShift;
    arch(ctx, dark + 'a6', x + 17, cover ? 47 : 78, 191, F);
    arch(ctx, stone + '5c', x + 27, cover ? 62 : 92, 171, F);
    arch(ctx, dark + 'df', x + 34, cover ? 76 : 108, 157, F);
    box(ctx, stone + '5e', x + 10, F - 39, 212, 8);
    box(ctx, dark + '5a', x + 4, F - 30, 225, 18);
  }

  // Layer 2 (Mid, 0.34x): stage-specific structures & flickering lights
  const midShift = ((camera * 0.34) % 289 + 289) % 289;
  for (let i = -1; i < 6; i++) {
    const x = i * 289 - midShift;
    switch (stage.theme) {
      case 'jungle':
        polygon(ctx, dark + 'd9', [[x, 0], [x + 47, 0], [x + 57, 207], [x + 143, 410], [x + 7, 410], [x + 23, 172]]);
        for (let j = 0; j < 5; j++) circle(ctx, base + 'd0', x + 43 + j * 35, 52 + Math.sin(j + i) * 28, 43);
        break;
      case 'ice':
        polygon(ctx, stone + 'a8', [[x + 12, F], [x + 45, 263], [x + 77, 320], [x + 122, 192], [x + 159, F]]);
        polygon(ctx, gold + '62', [[x + 122, 192], [x + 109, F], [x + 159, F]]);
        polygon(ctx, dark + 'ef', [[x + 146, 0], [x + 238, 0], [x + 195, 151]]);
        break;
      case 'wreck':
        polygon(ctx, dark + 'de', [[x + 18, F], [x + 81, 235], [x + 268, 268], [x + 229, 329], [x + 135, F]]);
        box(ctx, stone + 'c9', x + 153, 116, 8, 177);
        polygon(ctx, stone + '84', [[x + 164, 118], [x + 248 + Math.sin(time * 2.2 + i) * 5, 249], [x + 160, 232]]);
        break;
      default:
        box(ctx, stone + 'a4', x + 5, 122, 44, F);
        box(ctx, dark + 'a9', x + 10, 122, 9, F);
        box(ctx, gold + '5a', x - 1, 125, 55, 6);
        box(ctx, gold + '52', x - 1, F - 34, 55, 5);
        if (stage.theme === 'lava') {
          for (let j = 0; j < 7; j++) {
            ctx.strokeStyle = dark + 'e8';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(x + 116 + j * 7, 26 + j * 19, 6, 12, -0.3, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (stage.theme === 'palace') {
          box(ctx, gold + '52', x + 100, 90, 87, 5);
          box(ctx, stone + 'c8', x + 119, 98, 49, 92);
          polygon(ctx, gold + '9b', [[x + 126, 107], [x + 162, 107], [x + 144, 132]]);
          // Warm gently swaying palace lantern
          const lSway = Math.sin(time * 2.1 + i) * 4;
          ctx.strokeStyle = gold + '77';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + 215, 0);
          ctx.lineTo(x + 215 + lSway, 108);
          ctx.stroke();
          circle(ctx, 'rgba(255, 206, 120, 0.22)', x + 215 + lSway, 118, 22);
          box(ctx, '#c9493f', x + 206 + lSway, 108, 18, 22);
          box(ctx, '#ffe29c', x + 209 + lSway, 112, 12, 14);
        } else if (stage.theme === 'vault') {
          // Glittering background treasure mounds
          polygon(ctx, '#5c41289e', [[x + 76, F], [x + 118, F - 44], [x + 168, F - 34], [x + 216, F]]);
          polygon(ctx, '#c9974864', [[x + 92, F], [x + 124, F - 34], [x + 166, F - 26], [x + 198, F]]);
          const glint = 0.35 + 0.45 * Math.sin(time * 5 + i * 1.9);
          circle(ctx, `rgba(255, 236, 150, ${glint})`, x + 128, F - 25, 2.6);
          circle(ctx, `rgba(255, 245, 190, ${glint * 0.8})`, x + 162, F - 19, 2.0);
        } else {
          const symbol = stage.theme === 'crypt' ? '✦' : '◈';
          ctx.font = '48px Georgia';
          ctx.fillStyle = gold + '52';
          ctx.fillText(symbol, x + 112, 185);
        }
    }
    const torchX = x + stage.lane * 0.34;
    const torchY = 271;
    const flicker = 0.88 + Math.sin(time * 13 + i * 2.1) * 0.12;
    const aura = ctx.createRadialGradient(torchX, torchY, 0, torchX, torchY, 88 * flicker);
    aura.addColorStop(0, gold + '56');
    aura.addColorStop(1, gold + '00');
    box(ctx, aura, torchX - 92, torchY - 92, 184, 184);
    polygon(ctx, stone, [[torchX - 8, torchY + 6], [torchX + 8, torchY + 6], [torchX + 3, torchY + 23], [torchX - 3, torchY + 23]]);
    const lick = Math.sin(time * 11 + i) * 4.5;
    polygon(ctx, gold, [[torchX - 6, torchY + 5], [torchX - 7, torchY - 4], [torchX + lick, torchY - 20], [torchX + 7, torchY - 4], [torchX + 5, torchY + 5]]);
    circle(ctx, '#ffe2a1', torchX, torchY, 3);
  }

  // Layer 3 (Near-bg, 0.62x): subtle low-contrast architectural depth accents (never competes with traps!)
  const nearShift = ((camera * 0.62) % 360 + 360) % 360;
  ctx.save();
  ctx.globalAlpha = 0.34;
  for (let i = -1; i < 5; i++) {
    const nx = i * 360 - nearShift;
    if (stage.theme === 'jungle') {
      const sway = Math.sin(time * 2.4 + i) * 8;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(nx + 70, 0);
      ctx.quadraticCurveTo(nx + 70 + sway, 68, nx + 64 + sway * 1.4, 128);
      ctx.stroke();
    } else if (stage.theme === 'wreck' || stage.theme === 'crypt' || stage.theme === 'lava') {
      // Subtle hanging chain / rope silhouette at top ceiling
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nx + 95, 0);
      ctx.lineTo(nx + 95 + Math.sin(time * 1.9 + i) * 4, 78);
      ctx.stroke();
    } else {
      // Low-contrast cornice corbel near ceiling
      box(ctx, dark, nx + 24, 0, 26, 46);
      box(ctx, stone, nx + 20, 44, 34, 6);
    }
  }
  ctx.restore();

  for (let i = 0; i < 42; i++) {
    const x = (((i * 137 + 79 - camera * ((i % 3) + 1) * 0.064 - time * (5 + (i % 4))) % W) + W) % W;
    const y = ((i * 73) % 390) + 36 + 4 * Math.sin(time + i);
    circle(ctx, gold + (i % 3 ? '4c' : '84'), x, y, i % 4 === 0 ? 1.6 : 0.8);
  }
  ctx.restore();
}

function titleMotif(ctx, stage, time, scene = 'title') {
  const x = 872;
  const y = 245;
  const c = stage.color[2];
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = c + '65';
  for (const r of [114, 129, 145]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 20 + time * 0.08);
    box(ctx, c + '9b', -1, -145, 2, i % 5 === 0 ? 16 : 5);
    ctx.restore();
  }
  arch(ctx, '#13151bdd', -75, -120, 150, 246);
  arch(ctx, '#846b4f', -65, -108, 130, 231);
  arch(ctx, '#211a27', -61, -101, 122, 228);
  polygon(ctx, '#76502f', [[-65, 106], [-61, -11], [-49, -66], [-26, -90], [0, -96], [26, -90], [49, -66], [61, -11], [65, 106]]);
  polygon(ctx, '#2a232d', [[-49, 96], [-47, -14], [-33, -66], [0, -88], [33, -66], [47, -14], [49, 96]]);
  ctx.save();
  ctx.translate(0, -16 + 5 * Math.sin(time * 2.2));
  const relicGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
  relicGlow.addColorStop(0, 'rgba(255, 230, 145, 0.38)');
  relicGlow.addColorStop(1, 'rgba(255, 230, 145, 0)');
  box(ctx, relicGlow, -52, -52, 104, 104);
  polygon(ctx, '#f5d18d', [[0, -34], [25, -13], [20, 14], [0, 33], [-20, 14], [-25, -13]], '#1c1018', 2);
  polygon(ctx, '#8e623d', [[0, -27], [13, -10], [10, 13], [0, 24], [-10, 13], [-13, -10]]);
  polygon(ctx, '#58a89b', [[0, -17], [8, -6], [4, 13], [0, 18], [-4, 13], [-8, -6]]);
  ctx.restore();
  ctx.restore();

  // Animated Grim silhouette standing / celebrating by the treasure archway!
  const mockGrim = {
    id: 'grim',
    look: 'grim',
    isHero: true,
    alive: true,
    x: scene === 'ending' ? 872 : 764,
    y: 44,
    vy: 0,
    grounded: true,
    landed: -999,
    color: '#e3a473',
    maxHp: 0,
    hp: 0,
  };
  paintActor(ctx, mockGrim, stage, 0, time, Math.floor(time * PHYSICS.hz), 0, 0, 0, null, scene === 'ending' ? 'ending' : 'title');
}

function drawZones(ctx, stage, camera, time) {
  for (const z of stage.zones ?? []) {
    if (z.end < camera - 20 || z.x > camera + W + 20) continue;
    const x = z.x - camera;
    const w = z.end - z.x;
    const top = F - (z.level ?? 0);

    if (z.kind === 'wind') {
      const yTop = F - (z.yMax ?? 165);
      const yBot = F - (z.yMin ?? 8);
      const h = Math.max(24, yBot - yTop);
      const dir = (z.windVx ?? -115) < 0 ? -1 : 1;
      ctx.save();
      const wg = ctx.createLinearGradient(x, yTop, x + w, yTop);
      wg.addColorStop(0, 'rgba(130, 224, 255, 0.04)');
      wg.addColorStop(0.5, 'rgba(155, 232, 255, 0.14)');
      wg.addColorStop(1, 'rgba(130, 224, 255, 0.04)');
      box(ctx, wg, x, yTop, w, h);
      ctx.strokeStyle = 'rgba(176, 240, 255, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 7]);
      ctx.strokeRect(x, yTop, w, h);
      ctx.setLineDash([]);
      // Smooth curved wind streamlines + blowing flakes
      for (let i = 0; i < 7; i++) {
        const py = yTop + 14 + (i / 6) * (h - 28);
        const shift = ((time * 260 * dir + i * 57) % w + w) % w;
        const sx = x + shift;
        const len = Math.min(48, Math.max(14, dir < 0 ? sx - x : x + w - sx));
        const wave = Math.sin(time * 9 + i * 1.4) * 5;
        ctx.strokeStyle = 'rgba(218, 248, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, py);
        ctx.quadraticCurveTo(sx + dir * len * 0.5, py + wave, sx + dir * len, py);
        ctx.stroke();
        polygon(ctx, '#e2f9ffcc', [
          [sx + dir * len, py],
          [sx + dir * (len - 8), py - 4],
          [sx + dir * (len - 8), py + 4],
        ]);
        // Drifting snow/dust specks
        const fx = x + (((time * 185 * dir + i * 91) % w) + w) % w;
        const fy = py + Math.cos(time * 7 + i) * 7;
        circle(ctx, 'rgba(235, 250, 255, 0.72)', fx, fy, 1.8);
      }
      ctx.restore();
    } else if (z.kind === 'quicksand') {
      // Sunken swirling sand basin (non-lethal slow zone)
      const qsAsset = resolveTerrainAsset('zones', 'quicksand', 'base');
      const drewQs = Boolean(qsAsset && paintTiledStrip(ctx, qsAsset, x, top - 2, w, 22, x + camera, time));
      if (!drewQs) {
        box(ctx, '#6e471d', x - 2, top - 1, w + 4, 20);
        const sq = ctx.createLinearGradient(0, top - 2, 0, top + 18);
        sq.addColorStop(0, '#e8c474');
        sq.addColorStop(0.35, '#c49246');
        sq.addColorStop(1, '#7a4d20');
        box(ctx, sq, x, top - 2, w, 19);
      }
      // Inward-pulling sand eddies & sinking ripples (preserved over formal sprite for dynamic readability)
      ctx.save();
      if (drewQs) ctx.globalAlpha = 0.72;
      ctx.strokeStyle = '#5c3512';
      ctx.lineWidth = 1.8;
      for (let sx = x + 16; sx < x + w - 12; sx += 28) {
        const cy = top + 7;
        const phase = (time * 3.2 + sx * 0.05) % 1;
        const r = 10 * (1 - phase * 0.65);
        ctx.beginPath();
        ctx.ellipse(sx, cy, r, r * 0.36, 0, 0, Math.PI * 1.6);
        ctx.stroke();
        // Bubbling sand specks
        const by = top + 3 - Math.abs(Math.sin(time * 5 + sx)) * 4;
        circle(ctx, '#ffe29c99', sx + Math.sin(time * 4 + sx) * 4, by, 1.6);
      }
      // Subtle downward sink triangles
      for (let sx = x + 22; sx < x + w - 14; sx += 38) {
        const dip = Math.sin(time * 6 + sx) * 1.5;
        polygon(ctx, '#47250acc', [[sx - 5, top + 2 + dip], [sx + 5, top + 2 + dip], [sx, top + 9 + dip]]);
      }
      ctx.restore();
    } else if (z.kind === 'conveyor') {
      const dir = (z.speedDelta ?? 95) >= 0 ? 1 : -1;
      const accent = dir > 0 ? '#3ef2ff' : '#ffc145';
      const glow = dir > 0 ? 'rgba(62, 242, 255, 0.24)' : 'rgba(255, 193, 69, 0.24)';
      const convAsset = resolveTerrainAsset('zones', 'conveyor', dir > 0 ? 'fast' : 'slow', 'base');
      const drewConv = Boolean(convAsset && paintTiledStrip(ctx, convAsset, x, top - 4, w, 18, x + camera - time * 115 * dir, time));
      if (!drewConv) {
        // Mechanical housing & glow rim
        box(ctx, '#16131f', x - 2, top - 5, w + 4, 18);
        box(ctx, '#2b2838', x, top - 3, w, 14);
        // Moving belt treads
        const treadStep = 14;
        const treadOff = ((time * 115 * dir) % treadStep + treadStep) % treadStep;
        for (let sx = x + 8 + treadOff; sx < x + w - 8; sx += treadStep) {
          box(ctx, '#454057', sx, top - 2, 3, 12);
        }
      }
      box(ctx, glow, x + 6, top - 5, w - 12, 3);
      // Bold color-coded directional chevrons (cyan >> forward, amber << reverse)
      const step = 24;
      const offset = ((time * 120 * dir) % step + step) % step;
      for (let sx = x + offset; sx < x + w - 8; sx += step) {
        if (sx < x + 10) continue;
        polygon(ctx, accent, [
          [sx + dir * 6, top + 4],
          [sx - dir * 3, top - 1],
          [sx - dir * 3, top + 9],
        ], '#14101c', 1);
      }
      // Rotating end rollers with visible spokes!
      for (const rx of [x + 6, x + w - 6]) {
        ctx.save();
        ctx.translate(rx, top + 4);
        ctx.rotate(time * 7.5 * dir);
        circle(ctx, '#95a1b8', 0, 0, 6.2, '#14101c', 1.8);
        ctx.strokeStyle = '#1d1828';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0);
        ctx.moveTo(0, -4.5); ctx.lineTo(0, 4.5);
        ctx.stroke();
        circle(ctx, accent, 0, 0, 2);
        ctx.restore();
      }
    } else if (z.kind === 'iceSlip') {
      // Glossy slippery ice sheet with specular reflections & forward glide glints
      const iceAsset = resolveTerrainAsset('zones', 'iceSlip', 'base');
      const drewIce = Boolean(iceAsset && paintTiledStrip(ctx, iceAsset, x, top - 4, w, 15, x + camera, time));
      if (!drewIce) {
        const ig = ctx.createLinearGradient(0, top - 4, 0, top + 10);
        ig.addColorStop(0, '#f2fdff');
        ig.addColorStop(0.35, '#8ee8ff');
        ig.addColorStop(1, '#399ec4');
        box(ctx, ig, x, top - 4, w, 13);
        box(ctx, '#ffffff', x, top - 4, w, 2.5);
      }
      // Scrolling diagonal specular sheen bands
      ctx.save();
      if (drewIce) ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.rect(x, top - 4, w, 13);
      ctx.clip();
      const step = 34;
      const offset = ((time * 135) % step + step) % step;
      for (let sx = x - 16 + offset; sx < x + w + 16; sx += step) {
        polygon(ctx, 'rgba(255, 255, 255, 0.55)', [
          [sx, top + 9], [sx + 9, top - 4], [sx + 16, top - 4], [sx + 7, top + 9],
        ]);
      }
      ctx.restore();
      // Crisp forward skate chevrons
      const cStep = 36;
      const cOff = ((time * 150) % cStep + cStep) % cStep;
      for (let sx = x + cOff; sx < x + w - 10; sx += cStep) {
        if (sx < x + 8) continue;
        polygon(ctx, '#ffffffdd', [[sx + 7, top + 2], [sx - 1, top - 1], [sx - 1, top + 5]]);
      }
      // Distinct start/end frost boundary seams so normal ground vs slippery ice transition is unmistakable
      box(ctx, '#0c2138cc', x - 2, top - 5, 3, 16);
      box(ctx, '#dcfbff', x, top - 5, 2.5, 14);
      box(ctx, '#0c2138cc', x + w - 1, top - 5, 3, 16);
      box(ctx, '#dcfbff', x + w - 2.5, top - 5, 2.5, 14);
    }
  }
}

function drawSeesaws(ctx, seesaws, camera, time = 0) {
  for (const ss of seesaws ?? []) {
    if (ss.end < camera - 40 || ss.x > camera + W + 40) continue;
    const x1 = ss.x - camera;
    const x2 = ss.end - camera;
    const mx = ss.mid - camera;
    const y1 = F - seesawHeightAt(ss, ss.x);
    const y2 = F - seesawHeightAt(ss, ss.end);
    const baseY = F - ss.level;

    // Fulcrum triangle (formal sprite OR procedural fallback)
    const ssScale = VISUAL_SCALE.traps.large.seesaw;
    const fulcrumAsset = resolveTrapAsset('seesaw', 'fulcrum');
    if (!fulcrumAsset || !paintAsset(ctx, fulcrumAsset, mx, baseY + 26, Math.round(36 * ssScale), Math.round(24 * ssScale), time, { anchorX: 0.5, anchorY: 1 })) {
      polygon(ctx, '#4a3530', [[mx - 16, baseY + 26], [mx + 16, baseY + 26], [mx, baseY + 4]], '#181018', 2);
      circle(ctx, '#f2c777', mx, baseY + 5, 5, '#181018', 1.8);
    }

    // Tilting plank (formal sprite OR procedural fallback)
    ctx.save();
    const plankAsset = resolveTrapAsset('seesaw', 'plank');
    const plankLen = Math.hypot(x2 - x1, y2 - y1);
    const plankAngle = Math.atan2(y2 - y1, x2 - x1);
    if (!plankAsset || !paintAsset(ctx, plankAsset, mx, (y1 + y2) / 2 + 4, plankLen, Math.round(14 * ssScale), time, { anchorX: 0.5, anchorY: 0.5, rotation: plankAngle })) {
      ctx.strokeStyle = '#1b1116';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 4);
      ctx.lineTo(x2, y2 + 4);
      ctx.stroke();

      ctx.strokeStyle = '#c9884f';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 4);
      ctx.lineTo(x2, y2 + 4);
      ctx.stroke();

      ctx.strokeStyle = '#ffe0a3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 1);
      ctx.lineTo(x2, y2 + 1);
      ctx.stroke();
    }

    // Launch chevron when tilted up on left
    if (ss.tilt > 0.3) {
      const lx = x1 + 28;
      const ly = y1 - 12;
      polygon(ctx, '#ffe788', [[lx - 7, ly + 6], [lx, ly - 5], [lx + 7, ly + 6]]);
    }
    ctx.restore();
  }
}

function drawGeysers(ctx, geysers, camera, tick, time) {
  for (const g of geysers ?? []) {
    if (g.x + g.width < camera - 20 || g.x > camera + W + 20) continue;
    const x = g.x - camera;
    const w = g.width;
    const baseY = F - (g.level ?? 0);
    const gs = geyserState(g, tick);

    // Vent rim
    box(ctx, '#312338', x - 4, baseY - 6, w + 8, 8);
    box(ctx, gs.active ? '#8ce8ff' : gs.warning ? '#ffe082' : '#588299', x, baseY - 6, w, 4);

    if (gs.warning) {
      box(ctx, '#99ecff', x, baseY - 12, w * gs.progress, 4);
      for (let i = 0; i < 3; i++) {
        const bx = x + 6 + ((i * 13 + tick * 2) % Math.max(8, w - 12));
        const by = baseY - 10 - ((tick * 3 + i * 9) % 24);
        circle(ctx, '#c7f7ffaa', bx, by, 3.2);
      }
    }
    if (gs.active && gs.h > 8) {
      const grad = ctx.createLinearGradient(0, baseY - gs.h, 0, baseY);
      grad.addColorStop(0, 'rgba(235, 252, 255, 0.92)');
      grad.addColorStop(0.5, 'rgba(122, 224, 255, 0.72)');
      grad.addColorStop(1, 'rgba(72, 165, 225, 0.85)');
      box(ctx, grad, x + 2, baseY - gs.h, w - 4, gs.h);
      // Updraft chevrons
      const mid = x + w / 2;
      for (let k = 0; k < 3; k++) {
        const cy = baseY - ((time * 260 + k * 44) % Math.max(24, gs.h));
        polygon(ctx, '#ffffffcc', [[mid - 8, cy + 6], [mid, cy - 4], [mid + 8, cy + 6]]);
      }
    }
  }
}

function drawSwitches(ctx, switches, stage, run, camera, time) {
  for (const sw of switches ?? []) {
    if (sw.x + sw.width < camera - 300 || sw.x > camera + W + 300) continue;
    const x = sw.x - camera;
    const baseY = F - (sw.level ?? 0);
    const danger = sw.danger;
    const activeColor = danger ? '#ff6961' : '#54f0d8';
    const pressedColor = '#665b70';

    // Draw animated rune link wire + matching emblem on target so cause-and-effect is unmistakable!
    const targets = Array.isArray(sw.targets) ? sw.targets : sw.target ? [sw.target] : [];
    for (const tgt of targets) {
      let tx = null;
      let ty = baseY + 8;
      let badgeY = baseY - 22;
      if (tgt.kind === 'domino') {
        const d = (run?.dominoes ?? stage.dominoes ?? []).find(o => o.id === tgt.id);
        if (d) { tx = d.x + d.width / 2 - camera; ty = F - d.level + 8; badgeY = F - d.level - d.height - 20; }
      } else if (tgt.kind === 'barrel') {
        const b = (run?.barrels ?? stage.barrels ?? []).find(o => o.id === tgt.id);
        if (b) { tx = b.x + b.width / 2 - camera; ty = F - b.y + 8; badgeY = F - b.y - b.height - 16; }
      } else if (tgt.kind === 'collapse') {
        const c = (run?.collapsibles ?? stage.collapsibles ?? []).find(o => o.id === tgt.id);
        if (c) { tx = (c.x + c.end) / 2 - camera; ty = F - c.level + 8; badgeY = F - c.level - 16; }
      } else if (tgt.kind === 'spawner') {
        const sp = (stage.spawners ?? []).find(o => o.id === tgt.id);
        if (sp) { tx = sp.originX - camera; ty = F - sp.y; badgeY = F - sp.y - 18; }
      }
      if (tx !== null) {
        const flashAge = sw.pressed && run ? run.tick - sw.pressedTick : 999;
        const wireHot = sw.pressed && flashAge < 36;
        ctx.save();
        ctx.strokeStyle = wireHot ? '#fff08a' : sw.pressed ? '#ffe88855' : danger ? 'rgba(255,110,95,0.62)' : 'rgba(84,240,216,0.62)';
        ctx.lineWidth = wireHot ? 3.2 : 2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -time * (wireHot ? 140 : 42);
        ctx.beginPath();
        ctx.moveTo(x + sw.width / 2, baseY + 7);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        // Matching diamond rune badge on the linked target
        if (!sw.pressed || wireHot) {
          const rCol = wireHot ? '#fff08a' : activeColor;
          polygon(ctx, rCol, [[tx, badgeY - 6], [tx + 6, badgeY], [tx, badgeY + 6], [tx - 6, badgeY]], '#140e1c', 1.5);
        }
        ctx.restore();
      }
    }

    if (sw.x + sw.width < camera - 20 || sw.x > camera + W + 20) continue;
    const pulse = sw.pressed ? 0 : Math.sin(time * 9) * 1.6;
    // Formal sprite hook for floor switch (falls back to compressed base if pressed variant is omitted)
    const hasPressed = sw.pressed && Boolean(resolveTrapAsset('switch', 'pressed'));
    const swAsset = resolveTrapAsset('switch', sw.pressed ? 'pressed' : 'base', 'base');
    const drewSw = Boolean(
      swAsset &&
      paintAsset(ctx, swAsset, x + sw.width / 2, baseY + 2, sw.width * VISUAL_SCALE.traps.floor.switchW, VISUAL_SCALE.traps.floor.switchH, time, {
        anchorX: 0.5,
        anchorY: 1,
        scaleY: sw.pressed && !hasPressed ? 0.52 : 1,
      }),
    );
    if (!drewSw) {
      // Switch base & button plate
      box(ctx, '#241a2e', x - 3, baseY - 4, sw.width + 6, 6);
      const lift = sw.pressed ? 2 : 9;
      box(ctx, '#181020', x - 1, baseY - lift - 2, sw.width + 2, lift + 2);
      box(ctx, sw.pressed ? pressedColor : activeColor, x, baseY - lift, sw.width, lift - 1);
    }
    if (!sw.pressed) {
      const mid = x + sw.width / 2;
      // Matching diamond rune badge above switch
      polygon(ctx, activeColor, [
        [mid, baseY - 26 + pulse],
        [mid + 6, baseY - 20 + pulse],
        [mid, baseY - 14 + pulse],
        [mid - 6, baseY - 20 + pulse],
      ], '#140e1c', 1.5);
    }
  }
}

function drawDominoes(ctx, dominoes, camera, tick) {
  for (const dom of dominoes ?? []) {
    if (dom.x + dom.height < camera - 60 || dom.x - dom.height > camera + W + 60) continue;
    const pivotX = dom.x + dom.width / 2 - camera;
    const pivotY = F - dom.level;
    const dir = dom.dir ?? -1;
    let angle = dom.angle ?? 0;
    if (dom.state === 'falling') {
      const db = dominoBox(dom, tick);
      if (db) angle = db.angle;
    } else if (dom.state === 'fallen') {
      angle = Math.PI / 2;
    }
    const shakeX = dom.state === 'falling' && angle < 0.25 ? Math.sin(tick * 3.4) * 2.2 : 0;

    ctx.save();
    ctx.translate(pivotX + shakeX, pivotY);
    ctx.rotate(dir * angle);

    const alpha = dom.state === 'fallen' ? 0.45 : 1;
    ctx.globalAlpha = alpha;
    const domW = dom.width * VISUAL_SCALE.traps.large.dominoW;
    const domH = dom.height * VISUAL_SCALE.traps.large.dominoH;
    const domAsset = resolveTrapAsset('domino', dom.state === 'falling' ? 'falling' : 'base', 'base');
    if (domAsset) {
      if (dom.state === 'falling') {
        ctx.shadowColor = 'rgba(255, 224, 120, 0.72)';
        ctx.shadowBlur = 10;
      }
      if (paintAsset(ctx, domAsset, 0, 0, domW, domH, tick / PHYSICS.hz, { anchorX: 0.5, anchorY: 1 })) {
        ctx.restore();
        continue;
      }
    }
    const hw = domW / 2;
    // Carved stone pillar
    box(ctx, '#1b1320', -hw - 1.5, -domH - 1.5, domW + 3, domH + 2);
    box(ctx, dom.state === 'falling' ? '#e3a668' : '#9c8a82', -hw, -domH, domW, domH);
    box(ctx, dom.state === 'falling' ? '#ffe099' : '#d6c3b0', -hw + 3, -domH + 3, domW - 6, domH - 8);
    // Decorative stone bands
    for (let y = -domH + 16; y < -10; y += 22) {
      box(ctx, '#5c4b52', -hw + 2, y, domW - 4, 3);
    }
    // Lean-direction chevron when standing
    if (dom.state === 'standing') {
      polygon(ctx, '#ffe285cc', [
        [dir * 6, -dom.height - 9],
        [-dir * 3, -dom.height - 14],
        [-dir * 3, -dom.height - 4],
      ]);
    }
    ctx.restore();
  }
}

function drawBarrels(ctx, barrels, camera, tick, time) {
  for (const b of barrels ?? []) {
    if (b.x + 120 < camera || b.x - 120 > camera + W) continue;
    const x = b.x - camera;
    const y = F - (b.y + b.height);
    const cx = x + b.width / 2;
    const cy = y + b.height / 2;

    if (b.state === 'exploded') {
      const age = tick - b.explodeTick;
      const dur = b.blastTicks ?? 14;
      if (age >= 0 && age < dur) {
        const p = age / dur;
        const r = (b.blastRadius ?? 78) * (0.65 + 0.45 * p);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 0.85);
        circle(ctx, '#ff6830aa', cx, cy, r, '#ffe88a', 3);
        circle(ctx, '#ffb84dcc', cx, cy, r * 0.68);
        circle(ctx, '#fff7cc', cx, cy, r * 0.35);
        ctx.restore();
      }
      continue;
    }

    const jitter = b.state === 'fuse' ? Math.sin(tick * 2.8) * 3 : 0;
    const flash = b.state === 'fuse' && Math.floor(tick / 2) % 2 === 0;
    // Cartoon swelling bulge right before detonation!
    const bulge = b.state === 'fuse' ? 1 + Math.abs(Math.sin(time * 26)) * 0.14 : 1;
    // Blast radius warning ring during fuse countdown (or subtle caution ring on touchDetonate)
    if (b.state === 'fuse' || b.touchDetonate) {
      ctx.save();
      const br = b.blastRadius ?? 76;
      ctx.strokeStyle = b.state === 'fuse'
        ? `rgba(255, 224, 110, ${0.55 + 0.35 * Math.sin(time * 32)})`
        : 'rgba(255, 110, 80, 0.28)';
      ctx.lineWidth = b.state === 'fuse' ? 2.4 : 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, br, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(cx + jitter, cy);
    const kegScale = VISUAL_SCALE.traps.large.barrelBomb;
    ctx.scale(bulge * kegScale, (2 - bulge * 0.96) * kegScale);
    const kegAsset = resolveTrapAsset('barrelBomb', b.state === 'fuse' ? 'fuse' : 'base', 'base');
    if (kegAsset && paintAsset(ctx, kegAsset, 0, 0, b.width, b.height, time, { anchorX: 0.5, anchorY: 0.5 })) {
      ctx.restore();
      continue;
    }
    // Powder keg body
    box(ctx, '#1b0d14', -b.width / 2 - 1.5, -b.height / 2 - 1.5, b.width + 3, b.height + 3);
    box(ctx, flash ? '#fff099' : '#c93832', -b.width / 2, -b.height / 2, b.width, b.height);
    // Hazard iron bands
    box(ctx, '#382a34', -b.width / 2, -b.height / 2 + 5, b.width, 4);
    box(ctx, '#382a34', -b.width / 2, b.height / 2 - 9, b.width, 4);
    // Explosive emblem
    polygon(ctx, '#ffe266', [[0, -6], [6, 4], [-6, 4]]);
    // Sparking fuse on top
    ctx.strokeStyle = '#d6b78a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -b.height / 2);
    ctx.quadraticCurveTo(6, -b.height / 2 - 7, 10, -b.height / 2 - 5);
    ctx.stroke();
    const spark = 3 + Math.sin(time * 32) * 1.6;
    circle(ctx, '#fff299', 10, -b.height / 2 - 5, spark);
    ctx.restore();
  }
}

function drawCollapsible(ctx, col, camera, tick) {
  if (col.state === 'collapsed') return;
  if (col.end < camera - 20 || col.x > camera + W + 20) return;
  const shake = col.state === 'cracking' ? Math.sin(tick * 1.9) * 3 : 0;
  const x = col.x - camera;
  const w = col.end - col.x;
  const top = F - col.level + shake;

  const palette = col.style === 'ice'
    ? ['#6ec7e8', '#b8f2ff', '#1b4764']
    : col.style === 'deck' || col.style === 'bridge'
      ? ['#7f5036', '#d69963', '#2e1a12']
      : ['#6b5a55', '#d6b28a', '#241c24'];

  const colStyle = col.style || 'stone';
  const isCracking = col.state === 'cracking';
  const hasCrackedSprite = isCracking && Boolean(resolveTerrainAsset('collapsibles', colStyle, 'cracked', null));
  const colAsset = resolveTerrainAsset('collapsibles', colStyle, isCracking ? 'cracked' : 'base', 'base');
  const drewCol = Boolean(colAsset && paintThreeSlice(ctx, colAsset, x, top, w, 24, tick / PHYSICS.hz));

  if (!drewCol) {
    box(ctx, palette[2], x, top + 14, w, 10);
    box(ctx, palette[0], x, top, w, 16);
    box(ctx, palette[1], x, top, w, 4);
  }

  if (!drewCol || (isCracking && !hasCrackedSprite)) {
    const segs = Math.max(3, Math.round(w / 24));
    const sw = w / segs;
    ctx.strokeStyle = isCracking ? '#ffdd77' : '#18111c';
    ctx.lineWidth = isCracking ? 2.2 : 1.5;
    for (let i = 1; i < segs; i++) {
      const sx = x + i * sw;
      ctx.beginPath();
      ctx.moveTo(sx, top);
      ctx.lineTo(sx - 3, top + 8);
      ctx.lineTo(sx + 2, top + 16);
      ctx.stroke();
    }
  }

  if (isCracking) {
    const remain = Math.max(0, (col.collapseTick - tick) / Math.max(1, col.delayTicks));
    box(ctx, '#ff6d59', x, top + 16, w * (1 - remain), 4);
    for (let i = 0; i < 4; i++) {
      const dx = x + ((i * 31 + tick * 3) % Math.max(10, w));
      const dy = top + 18 + ((tick * 4 + i * 17) % 34);
      box(ctx, palette[1], dx, dy, 4, 4);
    }
  } else {
    const mid = x + w / 2;
    if (col.hammerOnly) {
      // Target emblem showing hammer impact point
      circle(ctx, '#ffbd6644', mid, top + 8, 9, '#ffd778', 1.6);
      circle(ctx, '#ffd778', mid, top + 8, 2.5);
    } else {
      polygon(ctx, '#ffe299c8', [[mid - 6, top + 7], [mid + 6, top + 7], [mid, top + 13]]);
    }
  }
}

function drawSpring(ctx, sp, camera, tick, flashTick) {
  if (sp.x + sp.width < camera - 10 || sp.x > camera + W + 10) return;
  const x = sp.x - camera;
  const base = F - (sp.level ?? 0);
  const age = flashTick !== undefined ? tick - flashTick : 999;
  const isExtended = age < 18;
  const stretch = isExtended ? Math.sin((age / 18) * Math.PI) * 14 : 0;
  const h = 11 + stretch;

  const spScaleW = VISUAL_SCALE.traps.floor.springW;
  const spScaleH = VISUAL_SCALE.traps.floor.springH;
  const hasExtendedSprite = isExtended && Boolean(resolveTrapAsset('spring', 'extended'));
  const spAsset = resolveTrapAsset('spring', isExtended ? 'extended' : 'base', 'base');
  const drewSpring = Boolean(
    spAsset &&
    paintAsset(ctx, spAsset, x + sp.width / 2, base, sp.width * spScaleW, (hasExtendedSprite ? Math.max(24, h + 12) : 22) * spScaleH, tick / PHYSICS.hz, {
      anchorX: 0.5,
      anchorY: 1,
      scaleX: isExtended && !hasExtendedSprite ? 1 - (stretch / 18) * 0.16 : 1,
      scaleY: isExtended && !hasExtendedSprite ? 1 + (stretch / 18) * 0.55 : 1,
    }),
  );

  if (!drewSpring) {
    box(ctx, '#2a1c36', x, base - 5, sp.width, 6);
    ctx.strokeStyle = '#d6b6ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 5, base - 4);
    ctx.lineTo(x + sp.width - 5, base - 4 - h * 0.45);
    ctx.lineTo(x + 5, base - 4 - h * 0.85);
    ctx.stroke();
    box(ctx, '#1a0f24', x - 2, base - h - 7, sp.width + 4, 8);
    box(ctx, isExtended ? '#fff2aa' : '#9c6bff', x - 1, base - h - 6, sp.width + 2, 6);
  }
  const mid = x + sp.width / 2;
  polygon(ctx, '#fff6cc', [[mid - 6, base - h - 10], [mid, base - h - 17], [mid + 6, base - h - 10]]);
}

function drawSpawnerDecor(ctx, stage, camera, time = 0) {
  const decorScale = VISUAL_SCALE.traps.large.spawnerDecor;
  for (const sp of stage.spawners ?? []) {
    if (!sp.sourceLook) continue;
    const sx = sp.originX - camera;
    if (sx < -60 || sx > W + 60) continue;
    const sy = F - sp.y;
    const decorAsset = resolveSpawnerDecorAsset(sp.sourceLook);
    if (sp.sourceLook === 'cannon') {
      if (decorAsset && paintAsset(ctx, decorAsset, sx + 4, sy + 2, Math.round(48 * decorScale), Math.round(36 * decorScale), time, { anchorX: 0.5, anchorY: 1 })) continue;
      box(ctx, '#4f3224', sx - 8, sy - 10, 32, 12);
      box(ctx, '#2d2d3a', sx - 12, sy - 24, 34, 16);
      circle(ctx, '#14111a', sx - 12, sy - 16, 7, '#6d7084', 2);
      circle(ctx, '#7d5034', sx + 4, sy - 4, 8, '#1a0e12', 2);
    } else if (sp.sourceLook === 'statueMouth') {
      if (decorAsset && paintAsset(ctx, decorAsset, sx + 11, sy - 19, Math.round(40 * decorScale), Math.round(48 * decorScale), time, { anchorX: 0.5, anchorY: 0.5 })) continue;
      box(ctx, '#6e605b', sx - 6, sy - 42, 34, 46);
      box(ctx, '#998982', sx - 2, sy - 38, 26, 38);
      box(ctx, '#26141d', sx - 6, sy - 22, 14, 14);
      circle(ctx, '#ff9d47', sx + 10, sy - 30, 3.5);
    }
  }
}

function drawSpawnerTelegraphs(ctx, stage, run, camera, tick, time) {
  for (const sp of stage.spawners ?? []) {
    const tel = spawnerTelegraph(sp, tick, run);
    if (!tel) continue;

    const p = tel.progress;
    const pulse = 0.55 + 0.45 * Math.sin(time * 28);

    if (sp.motion === 'drop') {
      const count = sp.fireOffsets?.length ?? 1;
      for (let i = 0; i < count; i++) {
        const originX = sp.originX + (sp.offsetStepX ?? 0) * i;
        const sx = originX - camera;
        if (sx + sp.width < -40 || sx > W + 40) continue;
        const cx = sx + sp.width / 2;
        const g = groundAt(stage, originX + sp.width / 2, run);
        const floorY = F - (g?.level ?? 0);

        ctx.save();
        ctx.strokeStyle = sp.style === 'lightning'
          ? `rgba(255, 244, 140, ${0.35 + p * 0.55})`
          : `rgba(255, 198, 120, ${0.22 + p * 0.42})`;
        ctx.lineWidth = sp.style === 'lightning' ? 3 : 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(cx, 24);
        ctx.lineTo(cx, floorY);
        ctx.stroke();
        ctx.setLineDash([]);

        const rx = (sp.width * 0.45 + 6) * (0.45 + 0.55 * p);
        ctx.fillStyle = `rgba(255, 92, 72, ${0.25 + p * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(cx, floorY - 1, rx, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe29c';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const jitter = Math.sin(tick * 2.2 + i) * (1 + p * 3);
        const topY = Math.max(14, F - sp.y);
        drawProjectileShape(ctx, { ...sp, angle: 0 }, sx + jitter, topY, sp.width, sp.height, time);
        ctx.restore();
      }
    } else {
      const sy = F - (sp.y + sp.height / 2);
      const sx = Math.min(W - 22, sp.originX - camera);
      if (sx < -40) continue;
      const isOverhead = (sp.motion === 'horizontal' || sp.motion === 'boomerang' || sp.motion === 'sine') && sp.y >= 46;
      const laneStroke = sp.motion === 'boomerang'
        ? `rgba(255, 224, 110, ${(0.34 + p * 0.45) * pulse})`
        : isOverhead
          ? `rgba(124, 224, 255, ${(0.32 + p * 0.44) * pulse})`
          : `rgba(255, 108, 86, ${(0.36 + p * 0.46) * pulse})`;
      const laneBand = isOverhead
        ? `rgba(124, 224, 255, ${0.06 + p * 0.08})`
        : `rgba(255, 92, 72, ${0.08 + p * 0.10})`;

      if (sp.motion === 'horizontal' || sp.motion === 'boomerang' || sp.motion === 'sine') {
        ctx.save();
        const span = Math.min(540, Math.max(220, sx));
        const x0 = Math.max(0, sx - span);
        // Subtle exact-height flight corridor band so LOW (jump!) vs HIGH (run under / bait!) is unmistakable
        box(ctx, laneBand, x0, F - (sp.y + sp.height), sx - x0, sp.height);
        ctx.strokeStyle = laneStroke;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = time * 140;
        ctx.beginPath();
        ctx.moveTo(x0, sy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (sp.motion === 'bounce') {
        // Predicted parabolic bounce arc + first ground impact ring for ironBall/cannonball/lavaBall/skull!
        ctx.save();
        const gAcc = sp.gravity ?? 840;
        const stepDt = 0.045;
        let simX = sp.originX + sp.width / 2;
        let simY = sp.y + sp.height / 2;
        let simVx = sp.vx ?? -310;
        let simVy = sp.vy ?? 420;
        ctx.strokeStyle = `rgba(255, 198, 108, ${(0.34 + p * 0.42) * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(simX - camera, F - simY);
        let bounceSpot = null;
        for (let k = 0; k < 22; k++) {
          simX += simVx * stepDt;
          simVy -= gAcc * stepDt;
          simY += simVy * stepDt;
          if (simY <= sp.height / 2) {
            simY = sp.height / 2;
            if (!bounceSpot) bounceSpot = simX - camera;
            simVy = Math.abs(simVy) * (sp.restitution ?? 0.88);
          }
          ctx.lineTo(simX - camera, F - simY);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (bounceSpot !== null && bounceSpot >= -20 && bounceSpot <= W + 20) {
          ctx.strokeStyle = '#ffcf78';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(bounceSpot, F - 2, 13, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (sp.motion === 'roller') {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 168, 92, ${(0.30 + p * 0.45) * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = time * 120;
        ctx.beginPath();
        ctx.moveTo(Math.max(0, sx - 280), F - 12);
        ctx.lineTo(sx, F - 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      const badgeX = Math.min(W - 28, Math.max(40, sx));
      const badgeY = Math.max(54, Math.min(F - 18, sy));
      const badgeBorder = isOverhead ? '#7ce0ff' : p > 0.6 ? '#ff6452' : '#ffd882';
      const badgeGlyph = sp.motion === 'boomerang' ? '⇄' : isOverhead ? '↑' : '!';
      ctx.save();
      circle(ctx, 'rgba(8, 5, 16, 0.85)', badgeX, badgeY, 18.2);
      circle(ctx, '#1b0f1ef2', badgeX, badgeY, 15.8, badgeBorder, 2.8);
      ctx.fillStyle = isOverhead ? '#e2f9ff' : '#fff3c4';
      ctx.font = '900 15px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeGlyph, badgeX, badgeY + 1);
      polygon(ctx, badgeBorder, [[badgeX - 21, badgeY], [badgeX - 12, badgeY - 6], [badgeX - 12, badgeY + 6]], '#0c0714', 1.4);
      ctx.restore();
    }
  }
}

function drawProjectileShape(ctx, p, x, y, w, h, time) {
  const projAsset = resolveTrapAsset(p.style, 'base');
  const rect = getProjectileDrawBox(p, x, y, w, h, projAsset);
  const cx = rect.cx;
  const cy = rect.cy;
  if (projAsset) {
    let rot = 0;
    let drawW = rect.drawW;
    let drawH = rect.drawH;
    if (ROTATING_PROJECTILES.has(p.style)) {
      rot = p.style === 'axe'
        ? (p.angle || -time * 13)
        : p.style === 'boomerang'
          ? (p.angle || -time * 16)
          : (p.angle ?? 0);
      if ((p.style === 'axe' || p.style === 'boomerang') && projAsset.width === undefined && projAsset.height === undefined) {
        const img = getLoadedImage(projAsset.src);
        if (img) {
          const frames = Math.max(1, projAsset.frames ?? 1);
          const aspect = (img.naturalWidth / frames) / Math.max(1, img.naturalHeight);
          if (Math.abs(aspect - 1) < 0.16) {
            const side = Math.max(drawW, drawH);
            drawW = side;
            drawH = side;
          }
        }
      }
    } else if (p.motion === 'drop' && (p.style === 'arrow' || p.style === 'arrowRain' || p.style === 'poisonArrow')) {
      rot = -Math.PI / 2;
      drawW = rect.drawH;
      drawH = rect.drawW;
    }
    ctx.save();
    // Crisp hitbox-proportioned dark rim shadow for projectiles that can blend into rich backgrounds (ST2 poisonArrow, ST3 axe, FINAL skull/ghostSwarm/spear)
    if (p.style === 'poisonArrow' || p.style === 'axe' || p.style === 'skull' || p.style === 'ghostSwarm') {
      const isAxe = p.style === 'axe';
      const isRound = isAxe || p.style === 'skull' || p.style === 'ghostSwarm';
      const rimR = isRound ? Math.min(w, h) * 0.52 : 9.2;
      circle(ctx, 'rgba(10, 6, 20, 0.46)', cx, cy, rimR);
      if (isAxe) {
        ctx.strokeStyle = 'rgba(255, 226, 152, 0.62)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, rimR * 0.94, rot, rot + Math.PI * 1.15);
        ctx.stroke();
      }
    }
    ctx.shadowColor = 'rgba(10, 6, 18, 0.80)';
    ctx.shadowBlur = p.style === 'poisonArrow' || p.style === 'axe' || p.style === 'skull' || p.style === 'ghostSwarm' ? 7 : 5;
    const drew = paintAsset(ctx, projAsset, cx, cy, drawW, drawH, time, { anchorX: 0.5, anchorY: 0.5, rotation: rot });
    ctx.restore();
    if (drew) {
      // Subtle bright tip highlight on slender horizontal projectiles for instant direction/height read
      if (SLENDER_PROJECTILES.has(p.style) && p.motion !== 'drop') {
        const isHigh = (p.y ?? 0) >= 46;
        const tipCol = p.style === 'poisonArrow'
          ? (isHigh ? '#b2fff0' : '#d6ff82')
          : isHigh
            ? 'rgba(176, 242, 255, 0.78)'
            : 'rgba(255, 232, 168, 0.82)';
        circle(ctx, '#140c1e', cx - drawW * 0.44, cy, 3.8);
        circle(ctx, tipCol, cx - drawW * 0.44, cy, 2.6);
      }
      return;
    }
  }

  // Apply matching Ver.8.0 visual scale to procedural projectile artwork as well
  x = rect.drawX;
  y = rect.drawY;
  w = rect.drawW;
  h = rect.drawH;

  ctx.save();
  switch (p.style) {
    case 'arrow':
    case 'arrowRain':
    case 'poisonArrow': {
      const poison = p.style === 'poisonArrow';
      const shaft = poison ? '#7be67c' : '#f2c985';
      const tip = poison ? '#c8ff8c' : '#fff2cf';
      if (p.motion === 'drop') {
        box(ctx, '#1b111c', cx - 3, y, 6, h - 6);
        box(ctx, shaft, cx - 1.8, y + 1, 3.6, h - 8);
        polygon(ctx, tip, [[cx, y + h + 2], [cx - 6, y + h - 10], [cx + 6, y + h - 10]], '#1b111c', 1.6);
      } else {
        box(ctx, '#1b111c', x + 4, cy - 3.5, w - 4, 7);
        box(ctx, shaft, x + 5, cy - 2, w - 7, 4);
        polygon(ctx, tip, [[x - 2, cy], [x + 11, cy - 6], [x + 11, cy + 6]], '#1b111c', 1.8);
        polygon(ctx, poison ? '#45b05e' : '#d45a55', [[x + w - 9, cy], [x + w + 2, cy - 6], [x + w - 2, cy], [x + w + 2, cy + 6]]);
        if (p.pierce) {
          ctx.strokeStyle = poison ? '#88ff9988' : '#ffe59988';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + w, cy - 4);
          ctx.lineTo(x + w + 18, cy - 4);
          ctx.moveTo(x + w, cy + 4);
          ctx.lineTo(x + w + 14, cy + 4);
          ctx.stroke();
        }
      }
      break;
    }

    case 'spear': {
      box(ctx, '#1b111c', x + 6, cy - 4, w - 6, 8);
      box(ctx, '#d9a464', x + 7, cy - 2.5, w - 8, 5);
      polygon(ctx, '#eef4ff', [[x - 4, cy], [x + 15, cy - 7], [x + 15, cy + 7]], '#1b111c', 2);
      polygon(ctx, '#e84855', [[x + 14, cy + 2], [x + 26, cy + 10], [x + 22, cy + 2]]);
      break;
    }

    case 'boomerang': {
      ctx.translate(cx, cy);
      ctx.rotate(p.angle || -time * 16);
      const r = Math.max(w, h) * 0.56;
      polygon(ctx, '#f5c256', [
        [-r, -r * 0.35], [-r * 0.1, -r * 0.9], [r * 0.95, -r * 0.2],
        [r * 0.45, r * 0.1], [-r * 0.15, -r * 0.38], [-r * 0.55, r * 0.25],
      ], '#1b1018', 2.2);
      polygon(ctx, '#e84855', [[-r * 0.78, -r * 0.22], [-r * 0.35, -r * 0.6], [-r * 0.25, -r * 0.3], [-r * 0.52, 0]]);
      break;
    }

    case 'axe': {
      ctx.translate(cx, cy);
      ctx.rotate(-time * 13);
      box(ctx, '#8f5d3b', -3, -12, 6, 24);
      polygon(ctx, '#e2e9f2', [[-12, -10], [2, -6], [2, 6], [-12, 10], [-15, 0]], '#1b111c', 2);
      polygon(ctx, '#c8d6e8', [[12, -10], [-2, -6], [-2, 6], [12, 10], [15, 0]], '#1b111c', 2);
      break;
    }

    case 'cannonball':
    case 'ironBall': {
      const r = Math.min(w, h) / 2;
      circle(ctx, '#383847', cx, cy, r, '#120d16', 2.4);
      circle(ctx, '#686b82', cx - r * 0.28, cy - r * 0.28, r * 0.34);
      ctx.translate(cx, cy);
      ctx.rotate(p.angle ?? 0);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        circle(ctx, '#9fa6bf', Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 2.2);
      }
      break;
    }

    case 'fireball':
    case 'lavaBall':
    case 'ember': {
      const r = Math.min(w, h) / 2;
      const trailX = p.motion === 'drop' ? cx : cx + r * 1.4;
      const trailY = p.motion === 'drop' ? cy - r * 1.4 : cy;
      polygon(ctx, '#ff6a33aa', [
        [cx - r * 0.6, cy - r * 0.7],
        [trailX, trailY],
        [cx + r * 0.6, cy + r * 0.7],
      ]);
      circle(ctx, '#ff592b', cx, cy, r, '#240b12', 2);
      circle(ctx, '#ffb84d', cx - 1, cy, r * 0.68);
      circle(ctx, '#fff7c2', cx - 2, cy - 1, r * 0.34);
      break;
    }

    case 'lavaWave': {
      polygon(ctx, '#ff5226', [
        [x, y + h], [x + w * 0.15, y + h * 0.2], [x + w * 0.45, y],
        [x + w * 0.8, y + h * 0.3], [x + w, y + h],
      ], '#240a10', 2);
      polygon(ctx, '#ffd266', [
        [x + w * 0.16, y + h], [x + w * 0.45, y + h * 0.25], [x + w * 0.72, y + h],
      ]);
      break;
    }

    case 'ghostSwarm': {
      const r = Math.min(w, h) * 0.48;
      circle(ctx, 'rgba(130, 224, 255, 0.35)', cx + 6, cy, r * 1.15);
      polygon(ctx, '#c8f2ff', [
        [cx - r, cy + r * 0.6], [cx - r, cy - r * 0.2], [cx, cy - r],
        [cx + r, cy - r * 0.2], [cx + r + 8, cy + r * 0.7], [cx + r * 0.2, cy + r * 0.4],
      ], '#1b2038', 1.8);
      circle(ctx, '#1b1430', cx - 4, cy - 2, 2.5);
      circle(ctx, '#1b1430', cx + 3, cy - 2, 2.5);
      break;
    }

    case 'lightning': {
      polygon(ctx, '#fff699', [
        [cx + 4, y], [cx - 8, y + h * 0.45], [cx + 2, y + h * 0.48],
        [cx - 6, y + h], [cx + 10, y + h * 0.42], [cx, y + h * 0.38],
      ], '#ffffff', 1.5);
      break;
    }

    case 'boulder':
    case 'rock': {
      const r = Math.min(w, h) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(p.angle ?? 0);
      polygon(ctx, '#8b7767', [
        [-r, -r * 0.25], [-r * 0.55, -r * 0.95], [r * 0.35, -r * 0.92],
        [r * 0.96, -r * 0.3], [r * 0.85, r * 0.62], [r * 0.1, r * 0.96],
        [-r * 0.72, r * 0.8],
      ], '#1b1218', 2.4);
      polygon(ctx, '#b8a28b', [[-r * 0.5, -r * 0.7], [r * 0.2, -r * 0.72], [r * 0.1, -r * 0.1], [-r * 0.6, -r * 0.15]]);
      break;
    }

    case 'barrel': {
      const r = Math.min(w, h) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(p.angle ?? 0);
      circle(ctx, '#945b38', 0, 0, r, '#1a0e12', 2.4);
      circle(ctx, '#c78552', 0, 0, r * 0.72, '#402619', 1.8);
      box(ctx, '#38303b', -r, -3, r * 2, 6);
      box(ctx, '#38303b', -3, -r, 6, r * 2);
      break;
    }

    case 'snowball': {
      const r = Math.min(w, h) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(p.angle ?? 0);
      // High-contrast deep-navy outer rim + warm coral caution halo so snowball pops cleanly over ice!
      circle(ctx, 'rgba(8, 16, 36, 0.52)', 0, 0, r + 5.5);
      circle(ctx, 'rgba(255, 112, 76, 0.36)', 0, 0, r + 3.2);
      circle(ctx, '#e8f8ff', 0, 0, r, '#070e20', 3.4);
      circle(ctx, '#ffffff', -r * 0.24, -r * 0.28, r * 0.40);
      // Bold coral spin band & slate-ice chunks for unmistakable rotation and approach readability
      ctx.strokeStyle = '#ff6b52';
      ctx.lineWidth = Math.max(2.2, r * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, -0.5, 1.3);
      ctx.stroke();
      polygon(ctx, '#1b3554', [[-r * 0.58, r * 0.14], [-r * 0.12, r * 0.04], [-r * 0.28, r * 0.54]], '#070e20', 1.3);
      polygon(ctx, '#294e78', [[r * 0.18, -r * 0.48], [r * 0.60, -r * 0.18], [r * 0.24, r * 0.14]], '#070e20', 1.3);
      circle(ctx, '#132842', r * 0.28, r * 0.36, r * 0.19);
      break;
    }

    case 'skull': {
      const r = Math.min(w, h) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(p.angle ?? 0);
      circle(ctx, '#efe7d2', 0, 0, r, '#1c1220', 2.4);
      circle(ctx, '#24182a', -r * 0.34, -r * 0.12, r * 0.24);
      circle(ctx, '#24182a', r * 0.34, -r * 0.12, r * 0.24);
      circle(ctx, '#ff6b70', -r * 0.34, -r * 0.12, r * 0.10);
      circle(ctx, '#ff6b70', r * 0.34, -r * 0.12, r * 0.10);
      box(ctx, '#24182a', -r * 0.35, r * 0.34, r * 0.7, r * 0.22);
      break;
    }

    case 'icicle': {
      polygon(ctx, '#9ae6ff', [
        [x + 1, y], [x + w - 1, y], [cx, y + h],
      ], '#0a1222', 2.8);
      polygon(ctx, '#ffffffdd', [[x + 5, y + 2], [cx, y + 2], [cx - 1, y + h * 0.7]]);
      circle(ctx, '#ff8d70', cx, y + h - 4, 2.6);
      break;
    }

    case 'statue': {
      box(ctx, '#1b131d', x - 1, y - 1, w + 2, h + 2);
      box(ctx, '#9c8c84', x + 1, y + 1, w - 2, h - 2);
      box(ctx, '#c7b8ab', x + 3, y + 3, w - 6, 8);
      box(ctx, '#2b1922', x + 6, y + 15, 6, 5);
      box(ctx, '#2b1922', x + w - 12, y + 15, 6, 5);
      box(ctx, '#ff9152', x + 8, y + 17, 2, 2);
      box(ctx, '#ff9152', x + w - 10, y + 17, 2, 2);
      box(ctx, '#3a242b', x + 7, y + h - 12, w - 14, 5);
      break;
    }

    default: {
      circle(ctx, '#ff8e66', cx, cy, Math.min(w, h) / 2, '#1c1018', 2);
      break;
    }
  }
  ctx.restore();
}

function drawProjectiles(ctx, stage, run, camera, time) {
  if (!run?.projectiles?.length) return;
  for (const p of run.projectiles) {
    if (!p.active) continue;
    const x = p.x - camera;
    const y = F - p.top;
    // Right-edge incoming alert for fast off-screen projectiles approaching Grim
    if (x > W - 8 && x < W + 280 && (p.vx ?? 0) < -40) {
      const ay = Math.max(54, Math.min(F - 18, y + p.height / 2));
      const isOverhead = (p.motion === 'horizontal' || p.motion === 'boomerang' || p.motion === 'sine') && p.y >= 46;
      const col = isOverhead ? '#7ce0ff' : '#ff6b57';
      ctx.save();
      circle(ctx, 'rgba(8, 5, 16, 0.85)', W - 24, ay, 15.6);
      circle(ctx, '#1a0e1df2', W - 24, ay, 13.4, col, 2.6);
      ctx.fillStyle = isOverhead ? '#e2f9ff' : '#fff3c4';
      ctx.font = '900 13px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isOverhead ? '↑' : '!', W - 24, ay + 1);
      polygon(ctx, col, [[W - 42, ay], [W - 34, ay - 5], [W - 34, ay + 5]], '#0c0714', 1.3);
      ctx.restore();
      continue;
    }
    if (x + p.width < -60 || x > W + 60) continue;

    // Motion streak / afterimage trail for crisp high-speed & height readability (Sec. 9)
    const speedMag = Math.hypot(p.vx || 0, p.vy || 0);
    if (speedMag > 140) {
      const nx = (p.vx || 0) / speedMag;
      const ny = -(p.vy || 0) / speedMag;
      const cx = x + p.width / 2;
      const cy = y + p.height / 2;
      const isSlender = SLENDER_PROJECTILES.has(p.style) && p.motion !== 'drop';
      const isOverheadProj = isSlender && (p.y ?? 0) >= 46;
      const trailLen = Math.min(isSlender ? 64 : 52, speedMag * (isSlender ? 0.13 : 0.105));
      ctx.save();
      const needsDarkBacking = p.style === 'poisonArrow' || p.style === 'axe' || p.style === 'spear' || p.style === 'arrow';
      const baseLineW = Math.min(10, Math.max(isSlender ? 4.4 : 3.4, p.height * 0.34));
      ctx.lineCap = 'round';
      if (needsDarkBacking) {
        ctx.strokeStyle = 'rgba(14, 10, 24, 0.60)';
        ctx.lineWidth = baseLineW + 3.0;
        ctx.beginPath();
        ctx.moveTo(cx - nx * 4, cy - ny * 4);
        ctx.lineTo(cx - nx * (trailLen + 4), cy - ny * (trailLen + 4));
        ctx.stroke();
      }
      ctx.strokeStyle = p.style === 'snowball' || p.style === 'icicle'
        ? 'rgba(12, 24, 48, 0.60)'
        : p.style === 'fireball' || p.style === 'lavaBall' || p.style === 'ember'
          ? 'rgba(255, 168, 76, 0.52)'
          : p.style === 'poisonArrow'
            ? (isOverheadProj ? 'rgba(134, 252, 224, 0.72)' : 'rgba(176, 255, 118, 0.74)')
            : p.style === 'axe'
              ? 'rgba(255, 220, 146, 0.72)'
              : p.style === 'boomerang'
                ? 'rgba(255, 224, 110, 0.56)'
                : isSlender
                  ? (isOverheadProj ? 'rgba(128, 228, 255, 0.58)' : 'rgba(255, 162, 102, 0.62)')
                  : 'rgba(255, 244, 218, 0.40)';
      ctx.lineWidth = baseLineW;
      ctx.beginPath();
      ctx.moveTo(cx - nx * 5, cy - ny * 5);
      ctx.lineTo(cx - nx * trailLen, cy - ny * trailLen);
      ctx.stroke();
      if (isSlender || p.style === 'axe') {
        ctx.strokeStyle = p.style === 'poisonArrow'
          ? '#ebffad'
          : p.style === 'axe'
            ? '#fff3cf'
            : isOverheadProj
              ? 'rgba(220, 250, 255, 0.72)'
              : 'rgba(255, 242, 198, 0.76)';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(cx - nx * 4, cy - ny * 4);
        ctx.lineTo(cx - nx * (trailLen * 0.68), cy - ny * (trailLen * 0.68));
        ctx.stroke();
      }
      ctx.restore();
    }

    if (p.motion === 'bounce' || p.motion === 'roller') {
      const g = groundAt(stage, p.x + p.width / 2, run);
      if (g) {
        const alt = Math.max(0, p.y - g.level);
        const factor = Math.max(0.28, 1 - alt / 160);
        const rollScale = VISUAL_SCALE.projectiles.rolling;
        ctx.fillStyle = `rgba(10, 6, 16, ${0.54 * factor})`;
        ctx.beginPath();
        ctx.ellipse(x + p.width / 2, F - g.level + 1.5, (p.width * 0.48 * rollScale) * factor, 4.6 * factor, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Predicted forward bounce arc for active skull / endgame bounce projectiles so players can time the jump cleanly
      if (p.motion === 'bounce' && (p.style === 'skull' || (run?.remaining ?? 9) <= 2)) {
        ctx.save();
        const gAcc = p.gravity || 840;
        const stepDt = 0.04;
        const pts = [];
        let simX = p.x + p.width / 2;
        let simY = p.y + p.height / 2;
        let simVx = p.vx || 0;
        let simVy = p.vy || 0;
        pts.push([simX - camera, F - simY]);
        for (let k = 0; k < 14; k++) {
          simX += simVx * stepDt;
          simVy -= gAcc * stepDt;
          simY += simVy * stepDt;
          if (simY <= p.height / 2) {
            simY = p.height / 2;
            simVy = Math.abs(simVy) * (p.restitution ?? 0.88);
          }
          pts.push([simX - camera, F - simY]);
        }
        ctx.setLineDash([5, 6]);
        if (p.style === 'skull') {
          ctx.strokeStyle = 'rgba(14, 9, 24, 0.62)';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
          ctx.stroke();
        }
        ctx.strokeStyle = p.style === 'skull' ? 'rgba(255, 232, 134, 0.72)' : 'rgba(255, 206, 122, 0.42)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // Subtle short next-bounce target ring while descending
      if (p.motion === 'bounce' && p.vy < -40 && p.y > 10) {
        const gAcc = p.gravity || 840;
        const disc = p.vy * p.vy + 2 * gAcc * p.y;
        const dt = (-(-p.vy) + Math.sqrt(Math.max(0, disc))) / gAcc;
        if (dt > 0.03 && dt < 0.65) {
          const landX = p.x + p.width / 2 + (p.vx || 0) * dt - camera;
          if (landX >= -10 && landX <= W + 10) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 206, 112, 0.62)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(landX, F - 2, 11, 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      // Snowball approaching grounded Grim: show crisp ground takeoff chevrons so ice contrast & jump point pop! (Sec. 19)
      if (p.style === 'snowball' && run?.hero?.alive && run.hero.grounded) {
        const dist = p.x - run.hero.x;
        if (dist > 40 && dist < 330) {
          const closing = Math.max(260, stage.speed + Math.abs(p.vx || 360));
          const idealLead = Math.round(closing * 0.24);
          const earlyLead = Math.round(closing * 0.36);
          const fade = Math.min(1, (330 - dist) / 70) * Math.min(1, (dist - 40) / 36);
          const pulse = 0.65 + 0.35 * Math.sin(time * 18);
          ctx.save();
          ctx.globalAlpha = fade * 0.80 * pulse;
          ctx.strokeStyle = '#ff7b5c';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const off of [idealLead, earlyLead]) {
            const gx = p.x - off - camera;
            if (gx < 24 || gx > W - 24) continue;
            ctx.beginPath();
            ctx.moveTo(gx - 5, F - 7);
            ctx.lineTo(gx + 3, F - 13);
            ctx.lineTo(gx - 5, F - 19);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    drawProjectileShape(ctx, p, x, y, p.width, p.height, time);
  }
}

function drawTakeoffGuide(ctx, edgeWorldX, groundY, camera, heroX, color, time, maxDist = 340, offsets = [24, 72]) {
  if (heroX === undefined) return;
  const dist = edgeWorldX - heroX;
  if (dist < 14 || dist > maxDist) return;
  const fade = Math.min(1, (maxDist - dist) / 80) * Math.min(1, (dist - 14) / 34);
  const pulse = 0.64 + 0.36 * Math.sin(time * 16);
  ctx.save();
  ctx.globalAlpha = fade * 0.84 * pulse;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const off of offsets) {
    const gx = edgeWorldX - off - camera;
    if (gx < 16 || gx > W - 16) continue;
    ctx.strokeStyle = '#140b1c';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(gx - 5, groundY - 7);
    ctx.lineTo(gx + 2, groundY - 12);
    ctx.lineTo(gx - 5, groundY - 17);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx - 5, groundY - 7);
    ctx.lineTo(gx + 2, groundY - 12);
    ctx.lineTo(gx - 5, groundY - 17);
    ctx.stroke();
  }
  ctx.restore();
}

function course(ctx, stage, run, camera, tick, time, retryHints = null) {
  const [, base, gold, stone] = stage.color;
  const heroX = run?.hero?.x;

  // 1. Pits (high-contrast cliff curb + physically accurate takeoff span chevrons so ST1 & FINAL pits never blend into floor/exit!)
  const resolvePitCap = pit => {
    const pitMat = pit.kind === 'deck' || stage.theme === 'wreck' ? 'wood' : stage.theme === 'ice' ? 'ice' : 'stone';
    return resolveTerrainAsset('pitCaps', stage.theme) || resolveTerrainAsset('pitCaps', pitMat);
  };
  for (const pit of stage.pits) {
    if (pit.end < camera - 20 || pit.x > camera + W + 20) continue;
    const x = pit.x - camera;
    const w = pit.end - pit.x;
    const chasm = ctx.createLinearGradient(0, F, 0, H);
    chasm.addColorStop(0, '#05040a');
    chasm.addColorStop(1, '#120a18');
    box(ctx, chasm, x, F, w, H - F);
    const hasPitCap = Boolean(resolvePitCap(pit));
    if (!hasPitCap) {
      // Bold high-contrast alternating hazard curb on both chasm lips
      box(ctx, '#140c1a', x - 9, F - 5, 10, 20);
      box(ctx, '#ffcf7d', x - 7, F - 4, 7, 16);
      box(ctx, '#ff6852', x - 8, F - 5, 8, 5);
      box(ctx, '#140c1a', x + w - 1, F - 5, 10, 20);
      box(ctx, '#ffcf7d', x + w, F - 4, 7, 16);
      box(ctx, '#ff6852', x + w, F - 5, 8, 5);
    }
    // Crisp downward chasm warning chevron inside pit mouth
    const mid = x + w / 2;
    polygon(ctx, 'rgba(255, 136, 98, 0.84)', [[mid - 8, F + 7], [mid + 8, F + 7], [mid, F + 18]], '#160a14', 1.6);
    const safeSpan = Math.max(64, stage.speed * 0.704 - w - 18);
    drawTakeoffGuide(
      ctx,
      pit.x,
      F,
      camera,
      heroX,
      '#ffcf7d',
      time,
      480,
      [24, Math.round(Math.min(82, safeSpan * 0.52)), Math.round(Math.min(132, safeSpan * 0.85))],
    );
    if (pit.kind === 'lava') {
      box(ctx, '#912e43', x, F + 65, w, H - F - 65);
      for (let j = 0; j < w; j += 17) circle(ctx, '#ec6b46', x + j, F + 70 + Math.sin(j + time * 7) * 5, 7);
    } else if (pit.kind === 'deck') {
      for (let j = 0; j < 10; j++) {
        const drop = (time * 48 + j * 9) % 90;
        box(ctx, j % 2 ? stone : base, x + ((j * 49) % w), F + 16 + drop, 7, 3);
      }
    }
  }

  // 2. Solid Land (formal horizontally-tiled ground strip OR procedural stone masonry)
  const groundAsset = resolveTerrainAsset('ground', stage.theme);
  for (const p of stage.land) {
    if (p.end < camera || p.x > camera + W) continue;
    const x = Math.max(-5, p.x - camera);
    const end = Math.min(W + 5, p.end - camera);
    const top = F - p.level;
    if (groundAsset && paintTiledStrip(ctx, groundAsset, x, top, end - x, H - top, x + camera, time, { tileHeight: H - F, repeatY: true })) {
      continue;
    }
    box(ctx, base, x, top, end - x, H - top);
    box(ctx, stone, x, top + 4, end - x, 18);
    box(ctx, stage.theme === 'ice' ? '#e1faff' : gold, x, top, end - x, stage.theme === 'ice' ? 4 : 2);
    for (let row = 0; row < 3; row++) {
      box(ctx, '#0a0a133b', x, top + 24 + row * 32, end - x, 3);
      for (let world = Math.floor(Math.max(camera, p.x) / 75) * 75 - (row % 2) * 37; world < p.end && world < camera + W; world += 75) {
        if (world > p.x) box(ctx, '#1010216e', world - camera, top + 25 + row * 32, 3, 31);
      }
    }
  }

  // 2a. Formal Pit Cliff Edge Caps + Crisp Edge Rim Highlights (always visible even over formal pitCaps sprites!)
  for (const pit of stage.pits) {
    if (pit.end < camera - 48 || pit.x > camera + W + 48) continue;
    const x = pit.x - camera;
    const w = pit.end - pit.x;
    const capAsset = resolvePitCap(pit);
    if (capAsset) {
      paintAsset(ctx, capAsset, x, F, 32, H - F, time, { anchorX: 1, anchorY: 0 });
      paintAsset(ctx, capAsset, x + w, F, 32, H - F, time, { anchorX: 1, anchorY: 0, flipX: true });
      // Subtle high-contrast lip accent so chasm boundary stands out cleanly against tiled ground & goal glow
      box(ctx, '#140c1ad8', x - 8, F - 4, 9, 6);
      box(ctx, '#ffcf7d', x - 7, F - 3, 7, 3);
      box(ctx, '#ff6852', x - 2, F - 3, 3, 12);
      box(ctx, '#140c1ad8', x + w - 1, F - 4, 9, 6);
      box(ctx, '#ffcf7d', x + w, F - 3, 7, 3);
      box(ctx, '#ff6852', x + w - 1, F - 3, 3, 12);
    }
  }

  // 2b. Surface & Air Zones (Quicksand, Conveyor, Slippery Ice, Wind)
  drawZones(ctx, stage, camera, time);

  // 3. Collapsing Floors & Seesaws
  for (const col of run?.collapsibles ?? stage.collapsibles ?? []) {
    drawCollapsible(ctx, col, camera, tick);
  }
  drawSeesaws(ctx, run?.seesaws ?? stage.seesaws ?? [], camera, time);

  // 4. Switches, Springs, Geysers, Dominoes, Explosive Barrels
  drawSwitches(ctx, run?.switches ?? stage.switches ?? [], stage, run, camera, time);
  for (const sp of stage.springs ?? []) {
    drawSpring(ctx, sp, camera, tick, run?.springFlash?.get(sp.id));
  }
  drawGeysers(ctx, stage.geysers ?? [], camera, tick, time);
  drawDominoes(ctx, run?.dominoes ?? stage.dominoes ?? [], camera, tick);
  drawBarrels(ctx, run?.barrels ?? stage.barrels ?? [], camera, tick, time);
  drawSpawnerDecor(ctx, stage, camera, time);

  // 5. Static, Periodic, Rotating & Creature Hazards
  for (const trap of stage.hazards) {
    const reachX = (trap.kind === 'pendulum' || trap.kind === 'firebar')
      ? [trap.pivotX - (trap.length ?? trap.armLen ?? 120) - 44, trap.pivotX + (trap.length ?? trap.armLen ?? 120) + 44]
      : [trap.x - (trap.moveX ?? 0) - 24, trap.x + trap.width + (trap.moveX ?? 0) + 24];
    if (reachX[1] < camera || reachX[0] > camera + W) continue;

    const st = trapState(trap, tick, run);
    const active = st.active;
    const warning = st.warning;

    // Rotating Fire Bar
    if (trap.kind === 'firebar') {
      const px = trap.pivotX - camera;
      const py = F - trap.pivotY;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 165, 80, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(px, py, trap.armLen ?? 76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      circle(ctx, '#4f3340', px, py, 9, '#190f1a', 2);
      circle(ctx, '#ffb866', px, py, 4);
      for (const orb of st.orbs) {
        const ox = orb.cx - camera;
        const oy = F - orb.cy;
        circle(ctx, '#ff4d26', ox, oy, orb.r + 1.5, '#260a10', 1.6);
        circle(ctx, '#ffbe4d', ox, oy, orb.r * 0.65);
        circle(ctx, '#fff7c4', ox, oy, orb.r * 0.3);
      }
      ctx.restore();
      continue;
    }

    // Moving Giant Gear
    if (trap.kind === 'gear') {
      const rObj = st.moved;
      const cx = rObj.x + rObj.width / 2 - camera;
      const cy = F - (rObj.y + (rObj.top - rObj.y) / 2);
      const rad = rObj.width / 2;
      // Track slot
      if (trap.moveX) {
        const tx = trap.x + trap.width / 2 - camera;
        box(ctx, '#1b1422aa', tx - trap.moveX, cy - 3, trap.moveX * 2, 6);
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rObj.spin);
      const gearScale = VISUAL_SCALE.traps.large.gear;
      const gearAsset = resolveTrapAsset('gear', 'base');
      if (gearAsset && paintAsset(ctx, gearAsset, 0, 0, rObj.width * gearScale, rObj.width * gearScale, time, { anchorX: 0.5, anchorY: 0.5 })) {
        ctx.restore();
        continue;
      }
      ctx.scale(gearScale, gearScale);
      const pts = [];
      for (let j = 0; j < 20; j++) {
        const a = (j * Math.PI) / 10;
        const rr = rad * (j % 2 ? 0.78 : 1.04);
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      polygon(ctx, '#9da7bd', pts, '#1b1320', 2);
      circle(ctx, '#586075', 0, 0, rad * 0.56, '#1b1320', 1.8);
      circle(ctx, '#ffe0a3', 0, 0, rad * 0.22);
      ctx.restore();
      continue;
    }

    // Stone Pillar Press
    if (trap.kind === 'press') {
      const x = trap.x - camera;
      const w = trap.width;
      const wDraw = w * VISUAL_SCALE.traps.large.press;
      const xDraw = x + (w - wDraw) / 2;
      const topY = F - st.ceilTop;
      const botY = F - st.curY;
      const h = Math.max(12, botY - topY);
      const jitter = warning ? Math.sin(tick * 2.4) * 3 : 0;

      ctx.strokeStyle = warning || active?.slamming ? '#ffaa66aa' : '#a8969e44';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(x + 2, botY, w - 4, Math.max(0, F - botY));
      ctx.setLineDash([]);

      const pressHead = resolveTrapAsset('press', 'head');
      const pressShaft = resolveTrapAsset('press', 'shaft');
      const pressCombined = resolveTrapAsset('press', warning ? 'warning' : 'base', 'base');
      let drewPress = false;
      if (pressHead) {
        const headH = pressHead.height ?? Math.min(h, Math.round(wDraw * 0.85));
        const shaftH = Math.max(0, h - headH);
        if (shaftH > 0) {
          if (!pressShaft || !paintVerticalTiled(ctx, pressShaft, xDraw + jitter, topY, wDraw, shaftH, true, time)) {
            box(ctx, '#1a121d', xDraw + jitter - 2, topY, wDraw + 4, shaftH + 2);
            box(ctx, '#6c5a61', xDraw + jitter, topY, wDraw, shaftH);
            box(ctx, '#99827e', xDraw + jitter + 4, topY, wDraw - 8, shaftH);
          }
        }
        drewPress = paintAsset(ctx, pressHead, x + w / 2 + jitter, botY, wDraw, headH, time, { anchorX: 0.5, anchorY: 1 });
      } else if (pressCombined) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(xDraw + jitter - 8, topY, wDraw + 16, h);
        ctx.clip();
        drewPress = paintAsset(ctx, pressCombined, x + w / 2 + jitter, botY, wDraw, Math.max(h, st.ceilTop), time, { anchorX: 0.5, anchorY: 1 });
        ctx.restore();
      }
      if (!drewPress) {
        box(ctx, '#1a121d', xDraw + jitter - 2, topY, wDraw + 4, h + 2);
        box(ctx, '#6c5a61', xDraw + jitter, topY, wDraw, h);
        box(ctx, '#99827e', xDraw + jitter + 4, topY, wDraw - 8, h - 10);
        box(ctx, warning ? '#ffd670' : '#d69766', xDraw + jitter, botY - 10, wDraw, 10);
      }
      if (warning) box(ctx, '#ffe48f', x, F - 5, w * st.progress, 4);
      continue;
    }

    // Swinging Pendulum (Axe / Warhammer / Ship Rigging)
    if (trap.kind === 'pendulum') {
      const px = trap.pivotX - camera;
      const py = F - trap.pivotY;
      const cx = st.cx - camera;
      const cy = F - st.cy;

      ctx.save();
      ctx.strokeStyle = '#ffcb8838';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(px, py, trap.length, Math.PI / 2 - trap.maxAngle, Math.PI / 2 + trap.maxAngle);
      ctx.stroke();
      ctx.setLineDash([]);

      circle(ctx, '#4f3f52', px, py, 7, '#18101c', 2);
      ctx.strokeStyle = trap.style === 'rigging' ? '#c99b66' : '#a9a2b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.translate(cx, cy);
      ctx.rotate(-st.angle);
      const pStyle = trap.style || 'axe';
      const pendScale = VISUAL_SCALE.traps.large.pendulum;
      const pendAsset =
        resolveTrapAsset('pendulum', pStyle, 'base') ||
        (pStyle === 'hammer' ? (resolveTrapAsset('pendulum:hammer', 'base') || resolveTrapAsset('hammer', 'base')) : null);
      const headW = (trap.headW ?? (pStyle === 'hammer' ? 44 : 38)) * pendScale;
      const headH = (trap.headH ?? (pStyle === 'hammer' ? 28 : 26)) * pendScale;
      if (pendAsset && paintAsset(ctx, pendAsset, 0, 0, headW, headH, time, { anchorX: 0.5, anchorY: 0.5 })) {
        ctx.restore();
        continue;
      }
      ctx.scale(pendScale, pendScale);
      if (trap.style === 'hammer') {
        box(ctx, '#18101c', -22, -14, 44, 28);
        box(ctx, '#7f879c', -20, -12, 40, 24);
        box(ctx, '#cfd8eb', -18, -10, 36, 7);
        box(ctx, '#e8a866', -22, -6, 6, 12);
        box(ctx, '#e8a866', 16, -6, 6, 12);
      } else if (trap.style === 'rigging') {
        box(ctx, '#734a31', -12, -10, 24, 20);
        polygon(ctx, '#efc073', [[-15, -6], [15, -6], [18, 8], [0, 14], [-18, 8]], '#1a1019', 2);
      } else {
        polygon(ctx, '#f0a690', [[-18, -8], [18, -8], [22, 6], [0, 14], [-22, 6]], '#1a1019', 2.2);
        polygon(ctx, '#fff0d4', [[-18, 4], [0, 12], [18, 4], [0, 8]]);
        circle(ctx, '#5e3c4c', 0, -2, 5);
      }
      ctx.restore();
      continue;
    }

    // Creature Traps: Carnivorous Plant / Giant Snake / Underworld Hand / Treasure Mimic
    if (trap.kind === 'chomp' || trap.kind === 'snake' || trap.kind === 'hand' || trap.kind === 'mimic') {
      const x = trap.x - camera;
      const w = trap.width;
      const baseY = F - (trap.baseY ?? 0);
      const h = st.h;
      const cx = x + w / 2;
      const jitter = warning ? Math.sin(tick * 2.6) * 2.5 : 0;

      const maxReach = trap.openH ?? (trap.kind === 'snake' ? 66 : trap.kind === 'hand' ? 62 : trap.kind === 'mimic' ? 44 : 54);
      if (warning) {
        // Unmistakable dashed vertical danger zone + pulsing "!" crest showing exact emergence area!
        ctx.save();
        const zoneCol = trap.kind === 'hand' ? 'rgba(242, 98, 255, 0.16)' : 'rgba(255, 118, 76, 0.15)';
        const borderCol = trap.kind === 'hand' ? '#f598ff' : '#ffd875';
        box(ctx, zoneCol, x + 2, baseY - maxReach, w - 4, maxReach);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x + 2, baseY - maxReach, w - 4, maxReach);
        ctx.setLineDash([]);
        // Pulsing compact "!" crest right above strike height
        const crestY = baseY - maxReach - 14 + Math.sin(time * 24) * 2.5;
        circle(ctx, '#1e0f20e6', cx, crestY, 10, borderCol, 2);
        ctx.fillStyle = '#fff2c2';
        ctx.font = '900 12px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', cx, crestY + 0.5);
        ctx.restore();
      }

      const creatureScale = VISUAL_SCALE.traps.creature;
      if (trap.kind === 'mimic') {
        const mimicAsset = resolveTrapAsset('mimic', active ? 'open' : warning ? 'warning' : 'base', 'base');
        const mf = VISUAL_SCALE.traps.mimicFrame;
        // Unified frame size for closed & open 160x192 mimic artwork (zero base-chest size jump!)
        const warnChatter = warning ? Math.sin(time * 34) * 0.055 : 0;
        const openPop = active ? Math.sin(Math.min(1, st.ext) * Math.PI) * 0.08 : 0;
        if (mimicAsset && paintAsset(ctx, mimicAsset, cx + jitter, baseY + mf.offsetY, w * mf.w, mf.h, time, {
          anchorX: 0.5,
          anchorY: 1,
          scaleX: 1 + warnChatter + openPop * 0.7,
          scaleY: 1 - warnChatter * 0.8 + openPop,
        })) {
          if (warning) box(ctx, '#ffdf78', x, baseY - 4, w * st.progress, 4);
          continue;
        }
        ctx.save();
        ctx.translate(cx + jitter, baseY);
        ctx.scale(creatureScale, creatureScale);
        // Comic chatter lid anticipation during warning
        const chatter = warning ? Math.abs(Math.sin(time * 34)) * 4.2 : 0;
        // Chest lower body
        box(ctx, '#1b1018', -w / 2 - 1, -20, w + 2, 20);
        box(ctx, '#8c5530', -w / 2, -19, w, 18);
        box(ctx, '#f2c85b', -w / 2, -14, w, 4);
        // Opening jaw lid
        const lidLift = active ? st.ext * 22 : warning ? 4 + st.progress * 5 + chatter : 0;
        if (active || warning) {
          // Mouth cavity + fangs + tongue (peeking during warning!)
          box(ctx, '#4f1024', -w / 2 + 2, -18 - lidLift, w - 4, lidLift + 4);
          for (let tx = -w / 2 + 5; tx <= w / 2 - 5; tx += 7) {
            polygon(ctx, '#fff5d8', [[tx - 2.5, -18 - lidLift], [tx + 2.5, -18 - lidLift], [tx, -12 - lidLift]]);
            if (active) polygon(ctx, '#fff5d8', [[tx - 2.5, -14], [tx + 2.5, -14], [tx, -20]]);
          }
          if (active) polygon(ctx, '#ff6b8b', [[-6, -15], [6, -15], [2, -26 - lidLift * 0.3]]);
        }
        // Gold lid
        box(ctx, '#1b1018', -w / 2 - 2, -28 - lidLift, w + 4, 10);
        box(ctx, warning ? '#cf8042' : '#b3713c', -w / 2 - 1, -27 - lidLift, w + 2, 8);
        box(ctx, '#ffda6b', -4, -23 - lidLift, 8, 6);
        if (warning) box(ctx, '#ffdf78', -w / 2, -4, w * st.progress, 4);
        ctx.restore();
        continue;
      }

      if (trap.kind === 'snake') {
        if (warning || active) drawTakeoffGuide(ctx, trap.x, baseY, camera, heroX, '#a8f078', time);
        // Trembling cracked earthen burrow mound + erupting dirt puffs during warning!
        const moundLift = warning ? 4 + st.progress * 6 : 0;
        polygon(ctx, '#5c432b', [[x - 10, baseY], [cx + jitter, baseY - 12 - moundLift], [x + w + 10, baseY]], '#1c1210', 2.2);
        // Ground fracture lines
        ctx.strokeStyle = warning ? '#ffdf78' : '#2a1b12';
        ctx.lineWidth = warning ? 2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 10, baseY - 2); ctx.lineTo(cx - 4, baseY - 10 - moundLift * 0.5); ctx.lineTo(cx + 3, baseY - 5); ctx.lineTo(cx + 9, baseY - 11 - moundLift * 0.5);
        ctx.stroke();
        if (warning) {
          box(ctx, '#ffdf78', x, baseY - 16 - moundLift, w * st.progress, 4);
          const snakeWarn = resolveTrapAsset('snake', 'warning');
          if (!snakeWarn || !paintAsset(ctx, snakeWarn, cx + jitter, baseY - 6 - moundLift * 0.5, w * 0.85, 22, time, { anchorX: 0.5, anchorY: 1 })) {
            // Peeking serpent crown & glowing eyes
            circle(ctx, '#8be063', cx + jitter, baseY - 12 - moundLift * 0.7, 7.5, '#142414', 1.8);
            circle(ctx, '#ffe852', cx + jitter - 3, baseY - 14 - moundLift * 0.7, 2.2);
            circle(ctx, '#ffe852', cx + jitter + 3, baseY - 14 - moundLift * 0.7, 2.2);
          }
          for (let d = 0; d < 4; d++) {
            const dx = cx + (d - 1.5) * 11 + Math.sin(tick * 0.7 + d * 2) * 3;
            const dy = baseY - 6 - ((tick * 2 + d * 7) % 22);
            circle(ctx, '#c7a46b', dx, dy, 2.5);
          }
        }
        if (active) {
          const snakeAsset = resolveTrapAsset('snake', 'base');
          if (snakeAsset) {
            const sw = w * creatureScale;
            const sh = maxReach * (1 + (creatureScale - 1) * 0.7);
            ctx.save();
            ctx.beginPath();
            ctx.rect(x - sw, baseY - sh - 24, sw * 3, sh + 24);
            ctx.clip();
            const drewSnake = paintAsset(ctx, snakeAsset, cx + jitter, baseY + Math.max(0, sh - h * (sh / maxReach)), sw, sh, time, { anchorX: 0.5, anchorY: 1 });
            ctx.restore();
            if (drewSnake) continue;
          }
          ctx.save();
          ctx.strokeStyle = '#142616';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, baseY - 4);
          ctx.quadraticCurveTo(cx - 12, baseY - h * 0.5, cx + 4, baseY - h + 10);
          ctx.stroke();

          ctx.strokeStyle = '#6ec452';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(cx, baseY - 4);
          ctx.quadraticCurveTo(cx - 12, baseY - h * 0.5, cx + 4, baseY - h + 10);
          ctx.stroke();

          // Serpent head + fangs + forked tongue
          const hx = cx + 4;
          const hy = baseY - h + 10;
          polygon(ctx, '#8be063', [[hx - 12, hy + 4], [hx + 12, hy], [hx + 4, hy - 12], [hx - 10, hy - 8]], '#142616', 2);
          circle(ctx, '#ffe052', hx - 3, hy - 4, 2.6);
          ctx.strokeStyle = '#ff4a68';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(hx - 11, hy);
          ctx.lineTo(hx - 20, hy - 3);
          ctx.lineTo(hx - 25, hy - 7);
          ctx.moveTo(hx - 20, hy - 3);
          ctx.lineTo(hx - 25, hy + 2);
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }

      if (trap.kind === 'hand') {
        // Glowing red-magenta underworld fissure + clawing fingertips & soul embers during warning!
        box(ctx, '#240b22', x - 8, baseY - 6, w + 16, 9);
        box(ctx, warning || active ? '#ff66e0' : '#963d8e', x - 3, baseY - 5, w + 6, 4.5);
        // Jagged glowing ground cracks
        ctx.strokeStyle = warning || active ? '#ffb8ff' : '#7a3573';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - 10, baseY + 2); ctx.lineTo(x + 6, baseY - 4); ctx.lineTo(cx, baseY + 3); ctx.lineTo(x + w - 4, baseY - 4); ctx.lineTo(x + w + 10, baseY + 2);
        ctx.stroke();
        if (warning) {
          box(ctx, '#ff9eff', x, baseY - 12, w * st.progress, 4);
          const handWarn = resolveTrapAsset('hand', 'warning');
          if (!handWarn || !paintAsset(ctx, handWarn, cx + jitter, baseY - 2, w * 0.9, 18 + st.progress * 8, time, { anchorX: 0.5, anchorY: 1 })) {
            // Skeletal fingertips clawing out of the fissure before full strike!
            const peek = 4 + st.progress * 11;
            for (const fx of [-9, -3, 3, 9]) {
              polygon(ctx, '#f5ebff', [[cx + fx + jitter - 2, baseY - 3], [cx + fx + jitter + 2, baseY - 3], [cx + fx + jitter, baseY - 3 - peek]], '#1b0f1f', 1.5);
            }
          }
          // Rising underworld sparks & dust
          for (let s = 0; s < 4; s++) {
            const sx = x + 4 + ((s * 11 + tick * 2) % Math.max(8, w - 8));
            const sy = baseY - 8 - ((tick * 3 + s * 9) % 28);
            circle(ctx, s % 2 ? '#ff88f2' : '#ff9955', sx, sy, 2.4);
          }
        }
        if (active) {
          const handAsset = resolveTrapAsset('hand', 'base');
          if (handAsset) {
            const hw = w * creatureScale;
            const hh = maxReach * (1 + (creatureScale - 1) * 0.7);
            ctx.save();
            ctx.beginPath();
            ctx.rect(x - hw, baseY - hh - 24, hw * 3, hh + 24);
            ctx.clip();
            const drewHand = paintAsset(ctx, handAsset, cx + jitter, baseY + Math.max(0, hh - h * (hh / maxReach)), hw, hh, time, { anchorX: 0.5, anchorY: 1 });
            ctx.restore();
            if (drewHand) continue;
          }
          // Skeletal forearm & grasping hand
          box(ctx, '#1b0f1f', cx - 8.5, baseY - h + 18, 17, Math.max(4, h - 18));
          box(ctx, '#dcd1e8', cx - 6, baseY - h + 18, 12, Math.max(4, h - 18));
          const hy = baseY - h + 18;
          circle(ctx, '#ede4f7', cx, hy, 13, '#1b0f1f', 2.2);
          for (const fx of [-11, -4.5, 3.5, 10]) {
            polygon(ctx, '#f7f0ff', [[cx + fx - 2.4, hy - 4], [cx + fx + 2.4, hy - 4], [cx + fx * 1.18, hy - 23]], '#1b0f1f', 1.6);
          }
        }
        continue;
      }

      // Default: Carnivorous Plant (chomp)
      const stemAsset = resolveTrapAsset('chomp', 'stem');
      const stemH = Math.max(4, h - 10);
      if (!stemAsset || !paintVerticalTiled(ctx, stemAsset, cx - 7, baseY - stemH, 14, stemH, true, time)) {
        box(ctx, '#265c3b', cx - 6, baseY - stemH, 12, stemH);
      }
      polygon(ctx, '#387d4c', [[x - 5, baseY], [cx, baseY - 12], [x + w + 5, baseY]], '#132418', 1.8);
      const headY = baseY - h + 12;
      const jawOpen = st.ext;
      const chompAsset = resolveTrapAsset('chomp', active ? 'open' : warning ? 'warning' : 'base', 'base');
      if (chompAsset && paintAsset(ctx, chompAsset, cx + jitter, headY, w * creatureScale, Math.round(w * 1.12 * creatureScale), time, {
        anchorX: 0.5,
        anchorY: 0.5,
        scaleX: 1 + jawOpen * 0.08,
        scaleY: 1 + jawOpen * 0.08,
      })) {
        if (warning) box(ctx, '#ffdf78', x, baseY - 4, w * st.progress, 3.5);
        continue;
      }
      ctx.save();
      ctx.translate(cx + jitter, headY);
      ctx.scale(creatureScale, creatureScale);
      circle(ctx, active ? '#cf4362' : warning ? '#e06358' : '#589e5c', 0, 0, 14 + jawOpen * 4, '#18101c', 2.2);
      if (active) {
        circle(ctx, '#471225', 0, -2, 10);
        for (let t = -8; t <= 8; t += 5) {
          polygon(ctx, '#fff4d4', [[t - 2, -10], [t + 2, -10], [t, -3]]);
          polygon(ctx, '#fff4d4', [[t - 2, 6], [t + 2, 6], [t, 0]]);
        }
      } else if (warning) {
        box(ctx, '#ffdf78', -w / 2, baseY - headY - 4, w * st.progress, 3.5);
      }
      ctx.restore();
      continue;
    }

    // Erupting Fire Pillar (Flame)
    if (trap.kind === 'flame') {
      const x = trap.x - camera;
      const w = trap.width;
      const baseY = F - (trap.baseY ?? 0);
      const maxH = trap.maxH ?? 116;
      box(ctx, '#3b1e28', x - 4, baseY - 6, w + 8, 8);
      box(ctx, warning || active ? '#ff9d47' : '#85403d', x, baseY - 6, w, 4);

      if (warning) {
        ctx.save();
        box(ctx, 'rgba(255, 130, 56, 0.14)', x + 2, baseY - maxH, w - 4, maxH);
        ctx.strokeStyle = '#ffbe66';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x + 2, baseY - maxH, w - 4, maxH);
        ctx.setLineDash([]);
        ctx.restore();
        box(ctx, '#ffe27a', x, baseY - 12, w * st.progress, 4);
        for (let i = 0; i < 4; i++) {
          const ex = x + 6 + ((i * 13 + tick * 2) % Math.max(8, w - 12));
          const ey = baseY - 8 - ((tick * 3 + i * 11) % 34);
          circle(ctx, '#ffb85c', ex, ey, 3.2);
        }
      }
      if (active) {
        const h = st.h;
        const grad = ctx.createLinearGradient(0, baseY - h, 0, baseY);
        grad.addColorStop(0, '#fff4b8');
        grad.addColorStop(0.45, '#ff8b38');
        grad.addColorStop(1, '#d63333');
        box(ctx, grad, x + 2, baseY - h, w - 4, h);
        const sway = Math.sin(time * 24) * 5;
        polygon(ctx, '#ffe58c', [[x + 2, baseY - h + 6], [x + w / 2 + sway, baseY - h - 14], [x + w - 2, baseY - h + 6]]);
        box(ctx, '#fffbe0aa', x + w * 0.3, baseY - h + 8, w * 0.4, Math.max(0, h - 8));
      }
      continue;
    }

    // Static / Periodic Traps (roof, blade, spike, pulse, low, wall)
    const r = active ?? st.moved ?? trap;
    const x = r.x - camera;
    const y = F - r.top;
    const w = r.width;
    const h = r.top - r.y;
    const overhead = r.kind === 'roof' || r.kind === 'blade';

    if (overhead) {
      const outline = active ? '#ffbc94' : warning ? '#ffd777' : '#b9a0af';
      for (const edge of [x, x + w]) {
        ctx.strokeStyle = outline + (active || warning ? 'b8' : '64');
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 7]);
        const groundMark = F - (trap.y - 58);
        ctx.beginPath();
        ctx.moveTo(edge, y + h);
        ctx.lineTo(edge, groundMark);
        ctx.stroke();
        ctx.setLineDash([]);
        box(ctx, outline, edge - 2, groundMark - 6, 4, 7);
      }
    }

    if (overhead && !active) {
      box(ctx, '#655266', x, y - 5, w, 9);
      box(ctx, warning ? '#ffca79' : '#947a8d', x, y, w, 3);
      if (warning) box(ctx, '#ffdf8c', x, y + 6, w * st.progress, 3);
      continue;
    }

    const staticAsset = resolveTrapAsset(trap.kind, 'base');
    if (active && trap.kind !== 'pulse' && staticAsset && paintAsset(ctx, staticAsset, x + w / 2, y + h, w, h, time, { anchorX: 0.5, anchorY: 1 })) continue;

    if (r.kind === 'roof' || r.kind === 'spike' || r.kind === 'pulse') {
      const isRoof = r.kind === 'roof';
      const isPulse = r.kind === 'pulse';
      const teeth = Math.max(2, Math.ceil(w / (isRoof ? 17 : 12)));
      if (isRoof) box(ctx, stone, x, y - 6, w, 10);
      else box(ctx, isPulse ? '#e9bb76' : '#a86459', x, F - r.y - 4, w, 4);

      if (isPulse) {
        if (warning || active) drawTakeoffGuide(ctx, r.x, F - r.y, camera, heroX, '#ffdc7d', time);
        const lamp = active ? '#fff0aa' : warning && Math.floor(tick / 5) % 2 === 0 ? '#fff0aa' : '#dda36e';
        box(ctx, '#3a2336', x - 5, y + h - 8, w + 10, 14);
        box(ctx, lamp, x - 5, y + h - 8, w + 10, 3);
        for (let lx = x + 3; lx < x + w; lx += 12) box(ctx, lamp, lx, y + h - 4, 5, 5);
        if (warning) {
          ctx.save();
          ctx.strokeStyle = '#ffdc7d';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(x, y, w, h);
          ctx.setLineDash([]);
          ctx.restore();
          box(ctx, '#ffdc7d', x, y + h - 12, w * st.progress, 4);
        }
      }

      if (!isPulse || active) {
        const spikeH = h * VISUAL_SCALE.traps.floor.spikeH;
        const spikeTop = isRoof ? y : y + h - spikeH;
        if (isPulse && staticAsset && paintAsset(ctx, staticAsset, x + w / 2, y + h, w, spikeH, time, { anchorX: 0.5, anchorY: 1 })) {
          continue;
        }
        for (let j = 0; j < teeth; j++) {
          const a = x + (j * w) / teeth;
          const b = x + ((j + 1) * w) / teeth;
          const m = (a + b) / 2;
          const points = isRoof ? [[a, y], [b, y], [m, y + spikeH]] : [[a, y + h], [b, y + h], [m, spikeTop]];
          polygon(ctx, '#f19776', points, '#1e101c', 1.6);
          polygon(ctx, '#b85f59', [points[0], points[2], [(a + b) / 2, isRoof ? y : y + h]]);
        }
      }
    } else if (r.kind === 'blade') {
      box(ctx, '#665060', x, y - 6, w, 8);
      const blades = Math.max(1, Math.ceil(w / 52));
      const span = w / blades;
      for (let i = 0; i < blades; i++) {
        const cx = x + span * (i + 0.5);
        const cy = y + h / 2;
        const ring = Math.min(span, h) / 2;
        const teeth = [];
        for (let j = 0; j < 24; j++) {
          const angle = (j * Math.PI) / 12 + time * 6;
          const radius = ring * (j % 2 ? 0.77 : 1);
          teeth.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
        }
        polygon(ctx, '#f49880', teeth, '#1c101a', 1.4);
        circle(ctx, '#863b4b', cx, cy, ring * 0.56);
        circle(ctx, '#ffd1a0', cx, cy, ring * 0.16);
      }
      box(ctx, '#f4988082', x, y + h - 2, w, 2);
    } else if (r.kind === 'low') {
      box(ctx, '#1b111c', x - 1, y - 1, w + 2, h + 2);
      box(ctx, '#a86a59', x, y, w, h);
      box(ctx, '#f7bf90', x, y, w, 4);
      polygon(ctx, '#5c4858', [[x + 3, y + h - 3], [x + w - 4, y + 4], [x + w - 4, y + h - 3]]);
    } else {
      box(ctx, '#fff6cc', x - 3, y - 2, 5, h + 3);
      box(ctx, '#fff6cc', x - 3, y - 2, w + 6, 4);
      for (let i = 5; i < h - 2; i += 7) box(ctx, '#eeaf79', x + 3, y + i, w - 3, 3);
      polygon(ctx, '#ffe899bb', [[x - 16, y + h - 4], [x - 8, y + h - 14], [x - 8, y + h - 4]]);
    }
  }

  // 6. Spawner Telegraphs & Active Projectiles
  drawSpawnerTelegraphs(ctx, stage, run, camera, tick, time);
  drawProjectiles(ctx, stage, run, camera, time);

  // 7. Actionable Retry Hints (live-validated: ONLY show one spatially-consistent clue when front lane is safe!)
  if (retryHints && retryHints.length > 0 && run && !run.frontDangerUrgent) {
    const aliveMap = new Map(run.dead.filter(d => d.alive).map(d => [d.uid, d]));
    const hintByRef = new Map();
    for (const hint of retryHints) {
      if (hint.actorUid && !aliveMap.has(hint.actorUid)) continue;
      if (!hintByRef.has(hint.refId)) hintByRef.set(hint.refId, hint);
    }
    if (hintByRef.size > 0) {
      const activeOpps = run.opportunities ?? [];
      const oppBlocksJumpHint = activeOpps.some(o => o.kind === 'waitOverhead' || o.kind === 'switchReady');
      const oppBlocksSwitchHint = activeOpps.some(o => o.kind === 'baitProjectile' || o.kind === 'baitTrap');
      const pulse = 0.58 + 0.42 * Math.sin(time * 12);
      let shownRetry = 0;
      const hintCopy = k => (k === 'overhead' ? '前回素通り・通過後に跳ぶ' : k === 'switch' ? '前回未作動・跳ばずに踏む' : '前回素通り・早跳び狙い');
      const drawRetryBadge = (wx, wy, hint) => {
        if (shownRetry >= 1) return;
        if (hint.hintKind === 'switch' ? oppBlocksSwitchHint : oppBlocksJumpHint) return;
        const sx = wx - camera;
        if (sx < 44 || sx > W - 44) return;
        shownRetry++;
        const targetDead = hint.actorUid ? aliveMap.get(hint.actorUid) : null;
        ctx.save();
        if (targetDead) {
          const tx = targetDead.x - camera;
          const ty = F - targetDead.y - 26;
          if (tx >= 12 && tx <= W - 12) {
            ctx.strokeStyle = `rgba(255, 224, 102, ${0.42 * pulse})`;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([3, 5]);
            ctx.beginPath();
            ctx.moveTo(sx, wy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.strokeStyle = `rgba(255, 224, 102, ${0.76 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sx, wy, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const msg = hintCopy(hint.hintKind);
        ctx.font = '800 11px system-ui, "Hiragino Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = '#190f20';
        ctx.strokeText(msg, sx, wy - 26);
        ctx.fillStyle = '#ffe988';
        ctx.fillText(msg, sx, wy - 26);
        ctx.restore();
      };
      for (const sw of run.switches ?? []) {
        const hint = !sw.pressed ? hintByRef.get(sw.id) : null;
        if (hint && sw.x + sw.width > run.hero.x && sw.x < run.hero.x + 340) {
          drawRetryBadge(sw.x + sw.width / 2, F - (sw.level ?? 0) - 14, hint);
        }
      }
      for (const h of stage.hazards ?? []) {
        const hint = hintByRef.get(h.id);
        if (hint) {
          const targetDead = hint.actorUid ? aliveMap.get(hint.actorUid) : null;
          const hx = h.pivotX ?? (h.x + (h.width ?? 30) / 2);
          const hy = F - ((h.y ?? 20) + ((h.top ?? 60) - (h.y ?? 20)) / 2);
          const aheadOfTarget = !targetDead || hx >= targetDead.x - 16;
          if (aheadOfTarget && hx > run.hero.x - 140 && hx < run.hero.x + 340) drawRetryBadge(hx, hy, hint);
        }
      }
      for (const p of run.projectiles ?? []) {
        const hint = p.active && p.spawnerId ? hintByRef.get(p.spawnerId) : null;
        if (hint) {
          const targetDead = hint.actorUid ? aliveMap.get(hint.actorUid) : null;
          const aheadOfTarget = !targetDead || p.x + p.width >= targetDead.x - 12;
          if (aheadOfTarget && p.x > run.hero.x - 220 && p.x < run.hero.x + 320) {
            drawRetryBadge(p.x + p.width / 2, F - (p.y + p.height / 2), hint);
          }
        }
      }
    }
  }

  // 8. Exit Arch (formal goal_gate sprite with pulsing glow OR procedural arch)
  const gx = stage.goal - camera;
  if (gx >= -120 && gx < W + 20) {
    const goalAsset = resolveTerrainAsset('goal', stage.theme);
    if (goalAsset) {
      const openGlow = run?.remaining === 0 ? 1 : 0.48;
      const pulse = 0.85 + 0.15 * Math.sin(time * (run?.remaining === 0 ? 9 : 4));
      const aura = ctx.createRadialGradient(gx + 21, F - 74, 8, gx + 21, F - 74, 96 * pulse);
      aura.addColorStop(0, `rgba(255, 232, 148, ${0.46 * openGlow})`);
      aura.addColorStop(0.6, `rgba(255, 198, 92, ${0.18 * openGlow})`);
      aura.addColorStop(1, 'rgba(255, 198, 92, 0)');
      box(ctx, aura, gx - 76, F - 170, 194, 174);
      const goalW = VISUAL_SCALE.traps.floor.goalW;
      const goalH = VISUAL_SCALE.traps.floor.goalH;
      if (paintAsset(ctx, goalAsset, gx + 21, F, goalW, goalH, time, { anchorX: 0.5, anchorY: 1 })) {
        return;
      }
    }
    arch(ctx, gold, gx - 22, F - 150, 86, 150);
    arch(ctx, base, gx - 17, F - 143, 76, 143);
    box(ctx, gold, gx, F - 139, 3, 139);
    ctx.fillStyle = '#ffdda2';
    ctx.font = 'bold 15px system-ui';
    ctx.fillText('出口', gx + 10, F - 91);
  }
}

function drawOpportunities(ctx, run, camera, time, occupiedLabels = null) {
  const opps = run?.opportunities;
  if (!opps?.length) return;
  const pulse = 0.65 + 0.35 * Math.sin(time * 20);
  const heroX = run.hero.x - camera;
  const heroY = F - run.hero.y;
  // Sec. 8 & 41: when front lethal danger is urgent, dim rear opportunity overlays so survival takes priority
  const rearDim = run.frontDangerUrgent ? 0.26 : 1;

  for (const opp of opps) {
    const sx = opp.x - camera;
    const sy = F - opp.y;

    ctx.save();
    if (opp.kind === 'waitOverhead') {
      // Sec. 9: clearly distinguish "WAIT (still over Grim)" from "ATTACK READY (safely past Grim)"!
      ctx.globalAlpha = opp.learn ? 0.96 : 0.78;
      // Amber danger arc directly over Grim's jump zone while projectile hasn't cleared
      ctx.strokeStyle = `rgba(255, 166, 78, ${0.82 * pulse})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(heroX, heroY + VISUAL_SCALE.ui.waitArcY, 19, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      circle(ctx, 'rgba(255, 136, 72, 0.16)', sx, sy, 16, `rgba(255, 176, 86, ${0.85 * pulse})`, 2);
      if (opp.learn === 'highArrow') {
        const ly = heroY + VISUAL_SCALE.ui.waitLabelY;
        ctx.font = '900 13px system-ui, "Hiragino Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1b0d14';
        ctx.strokeText('まだ跳ぶな…', heroX, ly);
        ctx.fillStyle = '#ffd080';
        ctx.fillText('まだ跳ぶな…', heroX, ly);
        occupiedLabels?.push({ x: heroX, y: ly, hw: 58, hh: 13 });
      }
      ctx.restore();
      continue;
    }

    // Sec. 23 & 29: when front lethal danger demands immediate survival jump, NEVER distract with rear bait prompts!
    if (run.frontDangerUrgent && !opp.learn && (opp.kind === 'baitProjectile' || opp.kind === 'baitTrap')) {
      ctx.restore();
      continue;
    }

    const tx = opp.target.x - camera;
    const ty = F - opp.target.y - 28;
    const isFinish = opp.target.hp === 1;
    ctx.globalAlpha = opp.learn ? 1 : rearDim;

    if (opp.kind === 'baitProjectile' || opp.kind === 'baitTrap') {
      const group = opp.targets && opp.targets.length >= 2 ? opp.targets : null;
      const anyFinish = group ? group.some(d => d.hp === 1) : isFinish;
      // Crisp dashed sightline connecting safely-passed overhead/bouncing hazard -> targeted dead enemy / group!
      const lineCol = anyFinish ? `rgba(255, 224, 108, ${0.88 * pulse})` : `rgba(128, 234, 255, ${0.78 * pulse})`;
      const boxCol = anyFinish ? `rgba(255, 212, 92, ${0.94 * pulse})` : `rgba(146, 238, 255, ${0.82 * pulse})`;
      circle(ctx, anyFinish ? 'rgba(255, 224, 108, 0.24)' : 'rgba(128, 232, 255, 0.18)', sx, sy, 17, lineCol, 2.2);

      const isBounceArc = opp.kind === 'baitProjectile' && opp.proj?.motion === 'bounce' && opp.interceptPoint;

      if (group) {
        // Unified multi-target bracket for piercing simultaneous sweep!
        const xs = group.map(d => d.x - camera);
        const minX = Math.min(...xs) - 24;
        const maxX = Math.max(...xs) + 24;
        const midX = (minX + maxX) / 2;
        const topY = Math.min(...group.map(d => F - d.y - 62));
        const botY = Math.max(...group.map(d => F - d.y)) + 2;
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        if (isBounceArc) {
          const ix = opp.interceptPoint.x - camera;
          const iy = F - opp.interceptPoint.y;
          ctx.quadraticCurveTo((sx + ix) * 0.5, Math.min(sy, iy) - 24, midX, topY);
        } else {
          ctx.lineTo(midX, Math.min(topY - 8, sy));
          ctx.lineTo(midX, topY);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // Bracket frame spanning all interceptable enemies cleanly
        ctx.strokeStyle = boxCol;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(minX, topY, maxX - minX, botY - topY);
        ctx.fillStyle = anyFinish ? 'rgba(255, 220, 102, 0.10)' : 'rgba(130, 236, 255, 0.08)';
        ctx.fillRect(minX, topY, maxX - minX, botY - topY);
        // Compact ×N badge at bracket top
        ctx.font = '900 13px system-ui, "Hiragino Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#140c1f';
        ctx.strokeText(`×${group.length} 同時`, midX, topY - 10);
        ctx.fillStyle = anyFinish ? '#ffec94' : '#a8f4ff';
        ctx.fillText(`×${group.length} 同時`, midX, topY - 10);
      } else {
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = isFinish ? 2.6 : 2.1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        if (isBounceArc) {
          const ix = opp.interceptPoint.x - camera;
          const iy = F - opp.interceptPoint.y;
          ctx.quadraticCurveTo((sx + ix) * 0.5, Math.min(sy, iy) - 22, ix, iy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
          circle(ctx, 'rgba(255, 230, 120, 0.28)', ix, iy, 8, boxCol, 2);
        } else {
          ctx.lineTo(tx, Math.min(ty - 32, sy));
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.strokeStyle = boxCol;
        ctx.lineWidth = isFinish ? 2.5 : 2;
        ctx.strokeRect(tx - 22, ty - 31, 44, 58);
      }

      // Stage 1 learning hint OR safe endgame opportunity cue (ST3/ST5/ST6 when front lane is clear)
      if (opp.learn === 'highArrow' || opp.showJumpCue) {
        ctx.font = '900 14px system-ui, "Hiragino Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#100c1e';
        const cueX = Math.max(68, Math.min(W - 68, (sx + tx) / 2));
        const cueY = Math.max(58, Math.min(sy, ty) - 34);
        ctx.strokeText('今だ！跳べ！', cueX, cueY);
        ctx.fillStyle = anyFinish ? '#ffec94' : '#9ef6ff';
        ctx.fillText('今だ！跳べ！', cueX, cueY);
        occupiedLabels?.push({ x: cueX, y: cueY, hw: 60, hh: 14 });
      }
    } else if (opp.kind === 'switchReady') {
      ctx.strokeStyle = `rgba(84, 240, 216, ${0.78 * pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - 21, ty - 31, 42, 58);
      if (opp.learn === 'switch') {
        const swLabelY = sy - 44;
        ctx.font = '900 13px system-ui, "Hiragino Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#140c1f';
        ctx.strokeText('跳ばずに踏め！', sx, swLabelY);
        ctx.fillStyle = '#7dffea';
        ctx.fillText('跳ばずに踏め！', sx, swLabelY);
        occupiedLabels?.push({ x: sx, y: swLabelY, hw: 64, hh: 15 });
      }
    }
    ctx.restore();
  }
}

function paintActor(ctx, body, stage, camera, time, tick, deadCount, remainingCount = 1, deadIndex = 0, run = null, scene = 'play') {
  const pose = computeActorPose(body, stage, tick, time, scene);
  const isHurt = pose.isHurt;
  const isGhost = !body.isHero && (body.recovering || tick < body.ghostUntilTick);
  const activeAttackOpp = Boolean(run?.opportunities?.some(o => o.kind === 'baitProjectile' || o.kind === 'baitTrap'));
  const isTargeted = !body.isHero && Boolean(run?.opportunities?.some(o =>
    o.kind !== 'waitOverhead' && (o.targets ? o.targets.includes(body) : o.target === body),
  ));
  const isFinishable = !body.isHero && body.hp === 1 && (remainingCount <= 3 || isTargeted || body.maxHp >= 2);
  const isLastOrLow = !body.isHero && (remainingCount <= 2 || isFinishable) && (!activeAttackOpp || isTargeted);

  const x = body.x - camera + pose.hurtJolt;
  const y = F - body.y;
  const color = body.color;
  const phase = pose.phase;
  const sinkY = body.zoneEffect === 'quicksand' ? 4 : 0;

  ctx.save();
  ctx.translate(x, y + sinkY);
  if (isGhost) {
    ctx.globalAlpha = 0.58;
    for (let i = 0; i < 3; i++) {
      const mx = Math.sin(time * 12 + i * 2) * 9;
      const my = -4 + i * 4;
      circle(ctx, '#a6f0ff88', mx, my, 6 - i);
    }
  }

  const actorScale = getActorVisualScale(body);

  // Hero jump-ready footing halo (grounded / buffered / forced-airborne)
  if (body.isHero && scene === 'play') {
    if (run?.jumpReady) {
      ctx.fillStyle = 'rgba(255, 232, 168, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 17.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 238, 178, 0.74)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 16.5, 4.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (run?.jumpBuffered) {
      ctx.strokeStyle = 'rgba(126, 244, 255, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 15.5, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (run?.heroForcedAir) {
      ctx.strokeStyle = 'rgba(196, 145, 255, 0.84)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 15, 4.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (!body.isHero && isLastOrLow && (remainingCount <= 3 || isTargeted)) {
    const pulse = 0.44 + 0.36 * Math.sin(time * 14);
    ctx.strokeStyle = body.hp === 1 ? `rgba(255, 214, 92, ${pulse})` : `rgba(255, 198, 108, ${pulse * 0.72})`;
    ctx.lineWidth = body.hp === 1 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.ellipse(0, -28, 22, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground-locked contact shadow (stays on the floor as actors leap, amplifying jump height & grounding!)
  if (body.y >= -4 && scene !== 'title') {
    const gUnder = run ? groundAt(stage, body.x, run) : { level: 0 };
    if (gUnder) {
      const alt = Math.max(0, body.y - gUnder.level);
      const shadowLocalY = (F - gUnder.level) - (y + sinkY) + 2;
      const altScale = Math.max(0.32, 1 - alt / 135);
      const baseRx = 16.5 * (actorScale / 1.22);
      ctx.fillStyle = `rgba(9, 6, 15, ${(0.44 * altScale).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, shadowLocalY, baseRx * altScale, 4.3 * altScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clear zone feedback directly on affected actors
  if (body.zoneEffect === 'quicksand') {
    ctx.fillStyle = '#e5b967cc';
    ctx.beginPath();
    ctx.ellipse(0, -3, 16, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, '#ffe29c', -10 - (tick % 8), -6, 2.0);
    circle(ctx, '#ffe29c', 11, -5 - (tick % 6), 1.7);
  } else if (body.zoneEffect === 'conveyor') {
    const sparkCol = body.zoneDir > 0 ? '#3ef2ff' : '#ffc145';
    ctx.strokeStyle = sparkCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -3); ctx.lineTo(-26, -3);
    ctx.moveTo(-8, -9); ctx.lineTo(-20, -9);
    ctx.stroke();
  } else if (body.zoneEffect === 'iceSlip') {
    ctx.strokeStyle = '#d9fbffcc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -1); ctx.lineTo(-28, -1);
    ctx.moveTo(-12, -6); ctx.lineTo(-24, -6);
    ctx.stroke();
  } else if (body.zoneEffect === 'wind') {
    ctx.strokeStyle = '#d4f6ffcc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -30); ctx.lineTo(34, -30);
    ctx.moveTo(10, -18); ctx.lineTo(27, -18);
    ctx.stroke();
  }

  // Procedural cartoon squash & stretch, forward lean & bob around foot origin (0, 0)
  ctx.save();
  ctx.translate(0, pose.bobY);
  ctx.rotate(pose.tilt);
  ctx.scale(pose.scaleX, pose.scaleY);

  const actorAsset = resolveActorAsset(body.id, pose.state);
  let drewFormal = false;
  if (actorAsset) {
    // Subtle dark silhouette separation shadow so characters stand out from backgrounds & crowds
    ctx.save();
    ctx.shadowColor = isTargeted ? 'rgba(255, 224, 118, 0.55)' : 'rgba(8, 5, 16, 0.52)';
    ctx.shadowBlur = isTargeted ? 8 : (deadCount >= 4 ? 5 : 4);
    // Optional separate secondary treasure sack sprite tethered behind Grim's shoulder
    const sackAsset = body.isHero ? normalizeEntry(assets.actors[body.id]?.sack) : null;
    if (sackAsset) {
      const sk = VISUAL_SCALE.sack;
      paintAsset(ctx, sackAsset, sk.offsetX + pose.bagLagX, sk.offsetY + pose.bagLagY, sk.width, sk.height, time, {
        anchorX: sk.anchorX,
        anchorY: sk.anchorY,
        pivotX: sk.pivotX,
        pivotY: sk.pivotY,
        rotation: pose.bagTilt,
      });
    }
    const drawW = VISUAL_SCALE.actors.baseWidth * actorScale;
    const drawH = VISUAL_SCALE.actors.baseHeight * actorScale;
    drewFormal = paintAsset(ctx, actorAsset, 0, 0, drawW, drawH, time, { anchorX: 0.5, anchorY: 1 });
    ctx.restore();
  }

  if (!drewFormal) {
    // Apply identical Ver.8.0 visual scale to procedural fallback characters across all 8 stages!
    ctx.scale(actorScale, actorScale);
    // Crisp running dust puffs behind boots
    if (body.grounded && scene === 'play') {
      const puff = (tick % 12) / 12;
      circle(ctx, body.isHero ? '#ffe4b899' : '#d3bc9775', -8 - puff * 14, -1 - puff * 4, Math.max(0.5, 3.2 * (1 - puff)));
    }
    const stride = body.grounded ? Math.sin(phase) * 8.4 * pose.strideAmp : (body.vy > 0 ? -5.5 : 4.2);
    ctx.strokeStyle = body.look === 'grim' ? '#ae8062' : isHurt ? '#ff6474' : color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 4, -12);
      ctx.lineTo(dir * 4 + stride * dir * 0.65, -6);
      ctx.lineTo(dir * 4 + stride * dir, -(body.grounded ? 1 + Math.max(0, stride * dir * 0.55) : 4));
      ctx.stroke();
    }
    // Grim's treasure sack with comic secondary inertia & golden buckle glint!
    if (body.look === 'grim') {
      ctx.save();
      ctx.translate(-12 + pose.bagLagX, -17 + pose.bagLagY);
      ctx.rotate(pose.bagTilt);
      polygon(ctx, '#5e3c3c', [[2, -8], [-10, -5], [-11, 6], [-4, 10], [4, 7]], '#1a1118', 2);
      polygon(ctx, '#d69a51', [[-1, -7], [-8, -4], [-8, 5], [0, 7]]);
      box(ctx, '#5e3c3c', -4, -3, 7, 2.2);
      circle(ctx, '#fff0a8', -5, -1, 1.8);
      ctx.restore();
    }

    const bodyFill = isHurt ? '#ff4d63' : body.look === 'grim' ? '#cc8b59' : '#403449';
    polygon(ctx, bodyFill, [[-8, -29], [5, -27], [11, -17], [7, -10], [-8, -10], [-11, -19]], '#160e19', 2.2);
    box(ctx, isHurt ? '#ffd1d6' : color, -6, -19, 13, 5);

    if (body.look === 'wrap') {
      for (let i = 0; i < 3; i++) box(ctx, isHurt ? '#ffe0e4' : color, -8, -26 + i * 6, 14, 2);
    }
    if (body.look === 'headless') {
      circle(ctx, isHurt ? '#ff7d8d' : color, 9, -19 + Math.sin(phase) * 1.5, 8, '#160e19', 2);
      box(ctx, '#2b202c', 10, -21 + Math.sin(phase) * 1.5, 4, 3);
    } else {
      circle(ctx, '#1b1220', 2, -31, 10.6);
      circle(ctx, isHurt ? '#ff7d8d' : body.look === 'grim' ? '#e3a473' : color, 3, -31, 8.2);
      if (body.look === 'grim') {
        const hatLift = !body.grounded && (body.vy ?? 0) < -140 ? -2.2 : 0;
        box(ctx, '#46303b', -6, -43 + hatLift, 17, 7);
        box(ctx, '#765241', -10, -37 + hatLift, 25, 4);
        box(ctx, '#241f28', 7, -32, 4, 2);
        box(ctx, '#312631', 7, -26, 6, 2);
      } else if (isHurt) {
        // Comic wince "> <" eyes when damaged
        ctx.strokeStyle = '#1b0f1e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(3, -34); ctx.lineTo(7, -32); ctx.lineTo(3, -30);
        ctx.moveTo(11, -34); ctx.lineTo(8, -32); ctx.lineTo(11, -30);
        ctx.stroke();
      } else {
        box(ctx, '#2b2130', 3, -33, 4, 3);
        box(ctx, '#2b2130', 10, -33, 2, 3);
        box(ctx, '#ffe3a1', 4, -33, 2, 1);
      }
    }
    if (body.look === 'crown') polygon(ctx, color, [[-6, -37], [-7, -45], [-1, -41], [4, -46], [9, -41], [14, -45], [12, -36]], '#1a1019', 1.4);
    if (body.look === 'hood') polygon(ctx, '#594a72', [[-9, -27], [-8, -37], [1, -44], [12, -38], [15, -34], [0, -36], [-4, -29]], '#1a1019', 1.4);
    if (body.look === 'helm') {
      box(ctx, '#52637a', -6, -41, 18, 6);
      box(ctx, '#52637a', -4, -36, 8, 11);
    }
    if (body.look === 'pirate') polygon(ctx, '#693f48', [[-12, -36], [-5, -41], [2, -39], [6, -45], [14, -40], [17, -36]], '#1a1019', 1.4);
    if (body.look === 'horn') {
      polygon(ctx, '#e3dfbe', [[-4, -36], [-12, -39], [-14, -46], [-8, -42], [-2, -41]], '#1a1019', 1.2);
      polygon(ctx, '#e3dfbe', [[9, -36], [16, -39], [18, -46], [13, -42], [8, -41]], '#1a1019', 1.2);
    }
    if (body.look === 'mask') box(ctx, '#b7756d', -4, -37, 4, 14);
    if (body.look === 'talisman') box(ctx, '#e9c976', 9, -39 + Math.sin(phase) * 1.4, 4, 16);

    ctx.strokeStyle = isHurt ? '#ff8e9b' : color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(5, -24);
    ctx.lineTo(10, -20);
    const armLift = (scene === 'cleared' || scene === 'ending') ? -11 : (body.grounded ? 0 : -6);
    ctx.lineTo(12 + Math.cos(phase) * 3.4, -24 + armLift);
    ctx.stroke();
  }
  ctx.restore();

  // Dynamic overhead jump-availability chevron (upright, un-squashed, cleanly above enlarged hat!)
  if (body.isHero && scene === 'play') {
    const cy = VISUAL_SCALE.ui.heroChevronY;
    if (run?.jumpBuffered) {
      polygon(ctx, '#7ef4ff', [[-6.5, cy], [6.5, cy], [0, cy + 8.5]], '#141022', 1.7);
    } else if (run?.jumpReady) {
      polygon(ctx, '#ffe285', [[-6, cy + 1], [6, cy + 1], [0, cy + 8.5]], '#1c1220', 1.6);
    } else {
      ctx.strokeStyle = 'rgba(220, 200, 240, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, cy + 2); ctx.lineTo(5, cy + 2); ctx.lineTo(0, cy + 7.5); ctx.closePath();
      ctx.stroke();
    }
  }

  if (isHurt) {
    ctx.globalAlpha = 0.74;
    ctx.strokeStyle = '#ff5c72';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(2, -29, 28, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

}

// Drawn in a dedicated pass AFTER foregrounds so vault treasures/foliage never cover remaining undead HP badges!
function drawActorHpBadges(ctx, run, camera, tick) {
  const deadList = run?.dead;
  if (!deadList?.length) return;
  const deadCount = deadList.length;
  const remainingCount = run.remaining ?? 0;
  const targetedSet = new Set();
  for (const opp of run.opportunities ?? []) {
    if (opp.kind === 'waitOverhead') continue;
    if (opp.targets) for (const d of opp.targets) targetedSet.add(d);
    else if (opp.target) targetedSet.add(opp.target);
  }
  const largePack = remainingCount >= 5;
  const crowded = deadCount >= 5;
  const staggerOffsets = largePack ? [-13, 1, 13] : crowded ? [VISUAL_SCALE.ui.deadHpStaggerUp, VISUAL_SCALE.ui.deadHpStaggerDown] : [0];

  // Draw standard mobs first, then emphasized/targeted/hurt/major-leader badges on top
  const entries = [];
  for (let i = deadList.length - 1; i >= 0; i--) {
    const body = deadList[i];
    if (!body.alive || body.maxHp <= 0) continue;
    const isHurt = tick < (body.hurtUntilTick ?? -999);
    const isTargeted = targetedSet.has(body);
    const isMajor = body.maxHp >= 2;
    const isFinishable = body.hp === 1 && (remainingCount <= 3 || isTargeted || isMajor);
    const emphasized = isHurt || isTargeted || remainingCount <= 2 || isFinishable;
    entries.push({ body, idx: i, isHurt, isTargeted, isMajor, isFinishable, emphasized });
  }
  entries.sort((a, b) => Number(a.emphasized) - Number(b.emphasized) || Number(a.isMajor) - Number(b.isMajor));

  for (const { body, idx, isHurt, isTargeted, isMajor, isFinishable, emphasized } of entries) {
    const hurtJolt = isHurt ? Math.sin(tick * 2.6) * 2.2 : 0;
    const x = body.x - camera + hurtJolt;
    if (x < -48 || x > W + 48) continue;
    const y = F - body.y;
    const scale = (
      isHurt ? 1.24
      : remainingCount <= 2 ? 1.18
      : isFinishable ? 1.12
      : largePack ? (isMajor ? 0.96 : 0.78)
      : isMajor ? 1.04 : 0.94
    ) * VISUAL_SCALE.ui.heartScale;
    const heartSize = Math.max(8.0, (crowded ? 7.2 : 9.0) * scale);
    const spacing = Math.max(10.8, (crowded ? 10.8 : 13.8) * (isHurt ? 1.12 : largePack && !emphasized ? (isMajor ? 0.96 : 0.88) : 1.0));
    const totalW = (body.maxHp - 1) * spacing;
    const staggerY = staggerOffsets[idx % staggerOffsets.length];
    const baseY = Math.max(36, y - getActorHeadOffset(body) + staggerY);

    ctx.save();
    ctx.globalAlpha = emphasized ? 1 : largePack ? (isMajor ? 0.94 : 0.82) : crowded ? (isMajor ? 0.96 : 0.88) : 0.97;
    const padX = heartSize * 0.94;
    const bx = x - totalW / 2 - padX;
    const by = baseY - heartSize * 0.80;
    const bw = totalW + padX * 2;
    const bh = heartSize * 1.54;
    const bgFill = emphasized ? '#240f1ef5' : isMajor ? '#1b1124eb' : '#120c18dc';
    box(ctx, bgFill, bx, by, bw, bh);
    if (isFinishable && (remainingCount <= 3 || isTargeted)) {
      ctx.strokeStyle = '#ffd978';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(bx, by, bw, bh);
    } else if (isMajor) {
      ctx.strokeStyle = 'rgba(243, 198, 118, 0.70)';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx, by, bw, bh);
    } else {
      ctx.strokeStyle = 'rgba(255, 224, 196, 0.32)';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(bx, by, bw, bh);
    }
    for (let h = 0; h < body.maxHp; h++) {
      drawHeart(ctx, x - totalW / 2 + h * spacing, baseY, heartSize, h < body.hp);
    }
    ctx.restore();
  }
}

function drawEffects(ctx, camera, now, effects, frontDangerUrgent = false, occupiedLabels = null) {
  const placedLabels = occupiedLabels ? [...occupiedLabels] : [];
  const overlapsAny = (x, y, hw, hh) =>
    placedLabels.some(r => Math.abs(x - r.x) < hw + r.hw && Math.abs(y - r.y) < hh + r.hh);
  const claimLabel = (x, y, hw, hh, allowShift = true) => {
    if (!overlapsAny(x, y, hw, hh)) {
      placedLabels.push({ x, y, hw, hh });
      return y;
    }
    if (allowShift) {
      for (const dy of [-24, -48, 22]) {
        const ny = y + dy;
        if (ny >= 66 && ny <= F - 28 && !overlapsAny(x, ny, hw, hh)) {
          placedLabels.push({ x, y: ny, hw, hh });
          return ny;
        }
      }
    }
    return null;
  };
  // Reserve ST1 first causal defeat & major banners first so consecutive defeat/chain labels never overlap them
  const firstKillYMap = new WeakMap();
  for (const e of effects) {
    const age = now - e.at;
    if (e.type === 'firstKillLink' && age >= 0 && age <= 0.72 && !frontDangerUrgent) {
      const p = age / 0.72;
      const px0 = e.x - camera;
      const py0 = F - e.y - 19;
      const tx0 = (e.trapX ?? e.x) - camera;
      const ty0 = F - (e.trapY ?? e.y) - 14;
      const lx = Math.max(96, Math.min(W - 96, (px0 + tx0) * 0.5));
      const baseLy = Math.max(66, Math.min(py0, ty0) - 38 - p * 18);
      const placedLy = claimLabel(lx, baseLy, 84, 15, true) ?? baseLy;
      firstKillYMap.set(e, placedLy);
    } else if (e.type === 'allDefeated' && age >= 0 && age <= 1.55) {
      const p = age / 1.55;
      const urgent = Boolean(frontDangerUrgent || e.frontUrgent);
      const by = urgent ? (76 - p * 10) : (118 - p * 16);
      placedLabels.push({ x: W * 0.5, y: by + 10, hw: 170, hh: 36 });
    } else if (e.type === 'lastOne' && age >= 0 && age <= 1.05) {
      const p = age / 1.05;
      const by = (frontDangerUrgent ? 72 : 112) - p * 12;
      placedLabels.push({ x: W * 0.5, y: by, hw: 140, hh: 18 });
    }
  }

  for (const e of effects) {
    const age = now - e.at;
    const maxAge =
      e.type === 'curse' ? 0.24
      : e.type === 'syncWave' ? 0.26
      : e.type === 'firstKillLink' ? 0.72
      : e.type === 'stageBanner' ? 1.15
      : e.type === 'landDust' ? 0.28
      : e.type === 'corpse' ? 0.85
      : e.type === 'heroDeath' ? 0.78
      : e.type === 'heartBreak' ? (e.fatal ? 0.92 : 0.58)
      : e.type === 'explosion' ? 0.46
      : e.type === 'chain' ? 0.85
      : e.type === 'lastOne' ? 1.05
      : e.type === 'allDefeated' ? 1.55
      : 0.55;
    if (age < 0 || age > maxAge) continue;

    ctx.save();
    const px = e.x - camera;
    const py = F - e.y - 19;

    // STAGE 1 first verified causal defeat link: visually connects jump/switch -> trap -> defeated dead without pausing or slowing gameplay
    if (e.type === 'firstKillLink') {
      const p = age / maxAge;
      const alpha = p < 0.14 ? p / 0.14 : Math.max(0, 1 - (p - 0.55) / 0.45);
      const urgent = Boolean(frontDangerUrgent);
      const hx = (e.heroX ?? e.x) - camera;
      const hy = F - (e.heroY ?? 0) - 28;
      const tx = (e.trapX ?? e.x) - camera;
      const ty = F - (e.trapY ?? e.y) - 14;
      ctx.globalAlpha = urgent ? alpha * 0.34 : alpha * 0.92;
      // Glowing purple-gold causal arc linking Grim's action -> trap -> defeated enemy
      ctx.strokeStyle = e.causalSource === 'switchChain' ? '#7dffea' : '#e0b3ff';
      ctx.lineWidth = 3.0 * (1 - p * 0.5);
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo((hx + px) * 0.5, Math.min(hy, py, ty) - 34, px, py);
      ctx.stroke();
      ctx.setLineDash([]);
      // Brief highlight rings on triggering trap and defeated enemy
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 2.4 * (1 - p * 0.4);
      ctx.beginPath();
      ctx.arc(px, py, 16 + p * 32, 0, Math.PI * 2);
      ctx.stroke();
      if (Math.hypot(tx - px, ty - py) > 14) {
        ctx.strokeStyle = '#9ef6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx, ty, 12 + p * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Concise verified causal callout (strictly suppressed when front danger requires focus)
      if (!urgent) {
        const msg = e.causalSource === 'syncAirJump'
          ? '同調ジャンプで撃破！'
          : e.causalSource === 'switchChain'
            ? 'スイッチ連鎖で撃破！'
            : '避けた罠で撃破！';
        const lx = Math.max(96, Math.min(W - 96, (px + tx) * 0.5));
        const ly = firstKillYMap.get(e) ?? Math.max(66, Math.min(py, ty) - 38 - p * 18);
        ctx.font = '900 15px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#180c20';
        ctx.strokeText(msg, lx, ly);
        ctx.fillStyle = e.causalSource === 'syncAirJump' ? '#e8c4ff' : '#ffec94';
        ctx.fillText(msg, lx, ly);
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'stageBanner') {
      const p = age / maxAge;
      const alpha = p < 0.14 ? p / 0.14 : p > 0.74 ? Math.max(0, 1 - (p - 0.74) / 0.26) : 1;
      ctx.globalAlpha = frontDangerUrgent ? alpha * 0.55 : alpha * 0.94;
      const bx = W * 0.5;
      const by = 82 - (p < 0.14 ? (1 - p / 0.14) * 10 : 0);
      ctx.font = '900 18px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.6;
      ctx.strokeStyle = '#180d1f';
      ctx.strokeText(e.title || '', bx, by);
      ctx.fillStyle = '#ffe99c';
      ctx.fillText(e.title || '', bx, by);
      if (e.sub) {
        ctx.font = '800 13px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = '#180d1f';
        ctx.strokeText(e.sub, bx, by + 21);
        ctx.fillStyle = '#d6f5ff';
        ctx.fillText(e.sub, bx, by + 21);
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'syncWave') {
      const p = age / maxAge;
      const fromX = e.fromX - camera;
      const toX = e.toX - camera;
      const yLine = F - (e.y ?? 0) - 24;
      ctx.globalAlpha = Math.max(0, 1 - p) * (frontDangerUrgent ? 0.38 : 0.74);
      ctx.strokeStyle = '#d9b0ff';
      ctx.lineWidth = 2.8 * (1 - p) + 0.8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(fromX, yLine);
      ctx.quadraticCurveTo((fromX + toX) * 0.5, yLine - 24 * Math.sin(p * Math.PI), toX, yLine);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      continue;
    }

    if (e.type === 'allDefeated') {
      const p = age / maxAge;
      const alpha = p < 0.12 ? p / 0.12 : Math.max(0, 1 - (p - 0.62) / 0.38);
      const urgent = Boolean(frontDangerUrgent || e.frontUrgent);
      const kx = (e.killX ?? e.x) - camera;
      const ky = F - (e.killY ?? e.y) - 19;
      // Causal knockout shockwave ring right at the final-kill spot! (Skip hero-side ring when front danger is urgent!)
      if (p < 0.45) {
        const kp = p / 0.45;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - kp) * 0.90;
        ctx.strokeStyle = '#fff099';
        ctx.lineWidth = 5 * (1 - kp) + 1.2;
        ctx.beginPath();
        ctx.arc(kx, ky, 14 + kp * 145, 0, Math.PI * 2);
        ctx.stroke();
        if (!urgent) {
          ctx.strokeStyle = '#ff9866';
          ctx.lineWidth = 2.6 * (1 - kp) + 0.8;
          ctx.beginPath();
          ctx.arc(px, py, 20 + kp * 220, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalAlpha = urgent ? alpha * 0.88 : alpha;
      const bx = W * 0.5;
      const by = urgent ? (76 - p * 10) : (118 - p * 16);
      // Golden starburst behind banner (compact when front danger needs clear sightline)
      ctx.strokeStyle = '#ffe985';
      ctx.lineWidth = urgent ? 1.8 : 2.5;
      const innerRx = urgent ? 82 : 105;
      const outerRx = urgent ? (104 + p * 16) : (135 + p * 26);
      const innerRy = urgent ? 18 : 26;
      const outerRy = urgent ? (24 + p * 5) : (36 + p * 8);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + age * 1.4;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * innerRx, by + Math.sin(a) * innerRy);
        ctx.lineTo(bx + Math.cos(a) * outerRx, by + Math.sin(a) * outerRy);
        ctx.stroke();
      }
      ctx.font = urgent
        ? '900 22px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif'
        : '900 28px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = urgent ? 5 : 6;
      ctx.strokeStyle = '#1b0f22';
      ctx.strokeText(e.text || '死者全滅！出口へ走れ！', bx, by);
      ctx.fillStyle = '#ffec99';
      ctx.fillText(e.text || '死者全滅！出口へ走れ！', bx, by);
      // Causal subtitle so players immediately know WHICH trap delivered the final blow!
      if (e.subText) {
        ctx.font = urgent
          ? '800 13.5px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif'
          : '800 15px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#160b1d';
        ctx.strokeText(e.subText, bx, by + (urgent ? 23 : 29));
        ctx.fillStyle = '#d4f6ff';
        ctx.fillText(e.subText, bx, by + (urgent ? 23 : 29));
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'chain') {
      const p = age / maxAge;
      const urgent = Boolean(frontDangerUrgent);
      ctx.globalAlpha = Math.max(0, 1 - p * 0.9) * (urgent ? 0.66 : 1);
      const cx = Math.max(85, Math.min(W - 85, px));
      const baseCy = Math.max(66, (urgent ? Math.min(py - 48, 120) : py - 32) - p * 34);
      // Energy flash ring
      ctx.strokeStyle = '#ffe878';
      ctx.lineWidth = 3 * (1 - p) + 0.8;
      ctx.beginPath();
      ctx.arc(px, py, 10 + p * 54, 0, Math.PI * 2);
      ctx.stroke();
      // Crisp comic callout (nudged/suppressed if colliding with switch cue or firstKillLink)
      const placedCy = claimLabel(cx, baseCy, 68, 14, true);
      if (placedCy !== null) {
        ctx.font = urgent
          ? '900 15px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif'
          : '900 17px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#1c0f22';
        ctx.strokeText(e.text || '連鎖発動!', cx, placedCy);
        ctx.fillStyle = '#fff099';
        ctx.fillText(e.text || '連鎖発動!', cx, placedCy);
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'explosion') {
      const p = age / maxAge;
      const r = (e.radius ?? 78) * (0.35 + p * 0.95);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 4 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(px, F - e.y, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const a = i * (Math.PI * 2 / 14) + p * 0.5;
        const d = r * (0.45 + (i % 3) * 0.25);
        circle(ctx, i % 2 ? '#ff7b38' : '#fff0a0', px + Math.cos(a) * d, F - e.y + Math.sin(a) * d, 5 * (1 - p) + 1.5);
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'lastOne') {
      const p = age / maxAge;
      const urgent = Boolean(frontDangerUrgent);
      const alpha = p < 0.16 ? p / 0.16 : Math.max(0, 1 - (p - 0.55) / 0.45);
      ctx.globalAlpha = urgent ? alpha * 0.72 : alpha;
      const bx = W * 0.5;
      const by = (urgent ? 72 : 112) - p * 12;
      ctx.font = urgent
        ? '900 18px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif'
        : '900 22px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1b0d1f';
      ctx.strokeText(e.text || 'あと1体！仕留めろ！', bx, by);
      ctx.fillStyle = '#ffe588';
      ctx.fillText(e.text || 'あと1体！仕留めろ！', bx, by);
      ctx.restore();
      continue;
    }

    if (e.type === 'landDust') {
      const p = age / maxAge;
      const vs = VISUAL_SCALE.vfx.scale;
      ctx.globalAlpha = Math.max(0, 1 - p);
      for (const side of [-1, 1]) {
        const dx = side * (8 + p * 26 * vs);
        const dy = 16 - p * 8;
        circle(ctx, '#f7dfb6', px + dx, py + dy, 4.8 * vs * (1 - p * 0.6));
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'curse') {
      const vs = VISUAL_SCALE.vfx.scale;
      ctx.globalAlpha = Math.max(0, 1 - age / 0.24);
      ctx.strokeStyle = e.color || '#cfa5ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(px, py + 14, (9 + age * 72) * vs, (3.6 + age * 28) * vs, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (e.type === 'heartBreak') {
      const alpha = Math.max(0, 1 - age / maxAge);
      ctx.globalAlpha = alpha;
      const topY = F - e.y - 72;
      const spread = age * 52;
      const fall = age * age * 145;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(px + side * (5 + spread), topY - age * 22 + fall);
        ctx.rotate(side * age * 5.2);
        polygon(ctx, '#ff4d6d', [[0, -5.8], [side * 6.8, -3.4], [side * 4.6, 4.6], [0, 6.8]], '#1a0c16', 1.5);
        ctx.restore();
      }
      // Comic impact puff + crisp starburst lines behind the struck enemy
      const burstY = F - e.y - 26;
      ctx.strokeStyle = '#ffd1dc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, burstY, 10 + age * 66, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * (Math.PI / 3) + 0.3;
        const r1 = 12 + age * 24;
        const r2 = 22 + age * 52;
        ctx.strokeStyle = '#fff0a8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * r1, burstY + Math.sin(a) * r1);
        ctx.lineTo(px + Math.cos(a) * r2, burstY + Math.sin(a) * r2);
        ctx.stroke();
      }
      if (!e.suppressLabel) {
        const hitText = e.fatal && e.label ? `${e.label}で撃破！` : e.label ? `-1 ${e.label}` : '-1';
        const labelX = Math.max(66, Math.min(W - 66, px));
        const baseLy = topY - 12 - age * (e.fatal ? 22 : 28);
        const placedLy = claimLabel(labelX, baseLy, 74, 14, true);
        if (placedLy !== null) {
          ctx.font = e.fatal
            ? '900 16px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif'
            : '900 15px system-ui, "Hiragino Sans", "Yu Gothic", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = e.fatal ? 4.6 : 4;
          ctx.strokeStyle = '#1b0d18';
          ctx.strokeText(hitText, labelX, placedLy);
          ctx.fillStyle = e.fatal ? '#ffef9e' : '#fff2f4';
          ctx.fillText(hitText, labelX, placedLy);
        }
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'corpse' || e.type === 'heroDeath') {
      const isHero = e.type === 'heroDeath';
      const kind = classifyCause(e.cause || '');

      const alpha = Math.max(0, 1 - Math.max(0, age - 0.38) / 0.45);
      ctx.globalAlpha = alpha;

      let dx = -age * 175;
      let dy = -age * 225 + age * age * 475;
      let rot = -age * 10.5;
      let sx = age < 0.12 ? 1 + age * 2.6 : Math.max(0.55, 1.32 - age * 0.78);
      let sy = sx;

      if (kind === 'squash') {
        // Tom & Jerry accordion pancake flatten right on the floor!
        dx = -age * 28;
        dy = 16;
        rot = 0;
        sx = 1.92 - age * 0.28;
        sy = 0.24 + Math.sin(age * 28) * 0.055;
      } else if (kind === 'blast') {
        // Skyrocketing rocket spin with soot puff!
        dx = (isHero ? 60 : -145) * age;
        dy = -age * 375 + age * age * 525;
        rot = (isHero ? 1 : -1) * age * 17;
        circle(ctx, 'rgba(255, 220, 160, 0.36)', px + dx * 0.5, py + dy * 0.5, 14 * (1 - age));
      } else if (kind === 'roll') {
        // Fast backward bowling tumble along the floor
        dx = -age * 295;
        dy = -Math.abs(Math.sin(age * 14)) * 42;
        rot = -age * 20;
      } else if (kind === 'pit') {
        // Wile-E-Coyote flailing plunge downward
        dx = age * 22;
        dy = age * 195 + age * age * 265;
        rot = Math.sin(age * 26) * 0.48;
        sx = Math.max(0.42, 1 - age * 0.55);
        sy = sx;
      } else if (kind === 'spin') {
        // High-speed pinwheel whirl
        dx = -age * 210;
        dy = -age * 245 + age * age * 460;
        rot = -age * 26;
      } else if (kind === 'pierce') {
        // Sharp comic rear-recoil flip
        dx = -age * 235;
        dy = -age * 175 + age * age * 440;
        rot = -age * 8.5;
      } else if (kind === 'ice') {
        // Frost-rimmed slide-tumble
        dx = -age * 230;
        dy = -age * 185 + age * age * 430;
        rot = -age * 12;
      } else if (kind === 'fire') {
        // Sooty smoke-poof cartwheel
        dx = -age * 155;
        dy = -age * 270 + age * age * 490;
        rot = -age * 14;
        circle(ctx, 'rgba(60, 44, 58, 0.45)', px + dx * 0.65, py + dy * 0.65, 11 * (1 - age));
      }

      ctx.translate(px + dx, py - 7 + dy);
      ctx.rotate(rot);
      ctx.scale(sx, sy);

      const koScale = isHero
        ? VISUAL_SCALE.ko.hero
        : isLeaderActor(e.actorId)
          ? VISUAL_SCALE.ko.leader
          : VISUAL_SCALE.ko.dead;
      const koAsset = resolveActorAsset(isHero ? 'grim' : e.actorId, isHero ? 'death' : 'defeat');
      if (koAsset && paintAsset(ctx, koAsset, 0, 0, VISUAL_SCALE.ko.baseWidth * koScale, VISUAL_SCALE.ko.baseHeight * koScale, age, { anchorX: 0.5, anchorY: 0.5 })) {
        ctx.restore();
        continue;
      }
      ctx.scale(koScale, koScale);
      // Hero / Enemy comical knockout silhouette with X-eyes, cause-tint & orbiting stars
      const headCol = kind === 'fire' ? '#4a3d4c' : kind === 'ice' ? '#c8f4ff' : isHero ? '#e3a473' : (e.color || '#ffe4b5');
      const torsoCol = kind === 'fire' ? '#332836' : isHero ? '#cc8b59' : '#3e2d47';
      circle(ctx, headCol, 0, -6, 11, '#180f1c', 2.4);
      if (isHero) {
        // Grim's signature explorer hat flying slightly askew!
        box(ctx, '#46303b', -9, -22 - age * 16, 18, 6);
        box(ctx, '#765241', -13, -17 - age * 16, 26, 3.5);
      }
      polygon(ctx, torsoCol, [[-9, 4], [9, 4], [12, 18], [-12, 18]], '#180f1c', 2);
      ctx.strokeStyle = kind === 'fire' ? '#ffe8a8' : '#180f1c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -10); ctx.lineTo(-1, -5);
      ctx.moveTo(-1, -10); ctx.lineTo(-6, -5);
      ctx.moveTo(2, -10); ctx.lineTo(7, -5);
      ctx.moveTo(7, -10); ctx.lineTo(2, -5);
      ctx.stroke();
      for (let s = 0; s < 3; s++) {
        const sa = age * 12 + s * ((Math.PI * 2) / 3);
        const starX = Math.cos(sa) * 19;
        const starY = -19 + Math.sin(sa) * 7;
        polygon(ctx, kind === 'ice' ? '#b8f2ff' : '#ffe878', [[starX, starY - 4], [starX + 3.5, starY], [starX, starY + 4], [starX - 3.5, starY]]);
      }
      ctx.restore();
      continue;
    }

    if (e.type === 'ghost') {
      ctx.globalAlpha = Math.max(0, 1 - age / 0.55);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + age * 4;
        const r = 8 + age * 45;
        circle(ctx, '#99f3ff', px + Math.cos(a) * r, py + Math.sin(a) * r * 0.6 - age * 35, 3.5);
      }
      ctx.restore();
      continue;
    }

    ctx.globalAlpha = Math.max(0, 1 - age / 0.55);
    if (!paintAsset(ctx, assets.effects[e.type], px, py, 32, 32, age)) {
      for (let i = 0; i < 12; i++) {
        const a = i * 2.399;
        const d = age * (46 + i * 10);
        circle(ctx, e.color || '#ffe0a3', px + Math.cos(a) * d, py + Math.sin(a) * d + age * age * 48, (i % 3) + 1.5);
      }
    }
    ctx.restore();
  }
}

export function draw(ctx, stage, run, scene, now, effects, shake = null, retryHints = null, vfx = null, camOffset = 0) {
  const cover = scene === 'title' || scene === 'ending';

  // Formal full-frame key visual for Title, Stage Intro (by theme -> shared), & Ending.
  // Preserves 28:13 aspect ratio with zero gameplay sprite/parallax/vignette overlap;
  // automatically falls back to live stage preview (intro) or procedural cover (title/ending) when unset/unloaded.
  if (cover || scene === 'intro') {
    const panelEntry = resolvePanelAsset(scene, stage?.theme);
    const panelImage = panelEntry ? getLoadedImage(panelEntry.src) : null;
    if (panelImage) {
      box(ctx, '#100d18', 0, 0, W, H);
      const iw = Math.max(1, panelImage.naturalWidth);
      const ih = Math.max(1, panelImage.naturalHeight);
      const scale = Math.min(W / iw, H / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (W - dw) * 0.5;
      const dy = (H - dh) * 0.5;
      ctx.drawImage(panelImage, dx, dy, dw, dh);
      return;
    }
  }

  const worldTime = run ? run.tick / PHYSICS.hz : 0;
  const animTime = scene === 'cleared' || scene === 'ending' || scene === 'title' ? now : worldTime;
  const tick = run?.tick ?? 0;
  const camera = (run?.hero.x ?? 0) - stage.lane + camOffset;
  const sx = shake?.x ?? 0;
  const sy = shake?.y ?? 0;

  ctx.save();
  if (sx || sy) ctx.translate(sx, sy);

  backdrop(ctx, stage, camera, cover ? now : worldTime, cover);
  if (cover) {
    titleMotif(ctx, stage, now, scene);
  } else {
    course(ctx, stage, run, camera, tick, worldTime, retryHints);
    if (run) {
      // Crisp horizontal rush speed-lines (intensify on boost, final duel, or escape sprint)
      const boosted = run.hero.zoneEffect === 'iceSlip' || (run.hero.zoneEffect === 'conveyor' && run.hero.zoneDir > 0) || run.remaining <= 1;
      const stripe = stage.color[2] + (boosted ? '70' : '4c');
      for (let i = 0; i < 11; i++) {
        const shift = (worldTime * (150 + i * 13) + i * 67) % W;
        box(ctx, stripe, W - shift, F + 18 + i * 4, 22 + i * 3, 1.3);
      }
      // Subtle air-rush lines in upper sky for Pepsiman-like forward momentum
      const airCount = boosted ? 10 : 6;
      for (let i = 0; i < airCount; i++) {
        const shift = (worldTime * (440 + i * 48) + i * 193) % (W + 140);
        const lx = W + 60 - shift;
        const ly = 60 + ((i * 59) % 245);
        box(ctx, boosted ? 'rgba(255, 240, 195, 0.24)' : 'rgba(255, 240, 210, 0.12)', lx, ly, boosted ? 72 : 46, 1.5);
      }

      const deadCount = run.dead?.length ?? 0;
      const remCount = run.remaining ?? 0;
      const deadList = run.dead ?? [];
      // Draw non-emphasized dead first, then targeted/hurt/finisher dead in front so crowd targets stay legible! (Sec. 20)
      const targetedSet = new Set();
      for (const opp of run.opportunities ?? []) {
        if (opp.kind === 'waitOverhead') continue;
        if (opp.targets) for (const d of opp.targets) targetedSet.add(d);
        else if (opp.target) targetedSet.add(opp.target);
      }
      const priorityDead = [];
      for (let i = deadList.length - 1; i >= 0; i--) {
        const body = deadList[i];
        if (!body.alive) continue;
        const isPriority = targetedSet.has(body) || tick < (body.hurtUntilTick ?? -999);
        if (isPriority) {
          priorityDead.push({ body, i });
        } else {
          paintActor(ctx, body, stage, camera, worldTime, tick, deadCount, remCount, i, run, scene);
        }
      }
      for (const { body, i } of priorityDead) {
        paintActor(ctx, body, stage, camera, worldTime, tick, deadCount, remCount, i, run, scene);
      }
      if (run.hero?.alive) {
        paintActor(ctx, run.hero, stage, camera, animTime, tick, deadCount, remCount, 0, run, scene);
      }
      const occupiedLabels = [];
      if (scene === 'play') {
        drawOpportunities(ctx, run, camera, worldTime, occupiedLabels);
      }
      vfx?.draw(ctx, camera, F, W, Boolean(run?.frontDangerUrgent));
      drawEffects(ctx, camera, now, effects, Boolean(run?.frontDangerUrgent), occupiedLabels);
    } else {
      vfx?.draw(ctx, camera, F, W, false);
      drawEffects(ctx, camera, now, effects, false);
    }
  }
  if (cover) {
    vfx?.draw(ctx, camera, F, W, false);
    drawEffects(ctx, camera, now, effects, false);
  }
  const fgTime = cover ? now : worldTime;
  const fgSwayY = stage.theme === 'wreck' ? Math.sin(fgTime * 1.45) * 2.4 * 1.15 : 0;
  paintTiledLayer(ctx, assets.foregrounds[stage.theme], camera, 1.25, W, H, F, fgTime, {
    offsetY: fgSwayY,
    alpha: cover ? 1 : VISUAL_SCALE.backdrop.foregroundAlpha,
  });
  if (!cover && run) {
    drawActorHpBadges(ctx, run, camera, tick);
  }
  ctx.restore();

  const vignette = ctx.createRadialGradient(550, 265, 235, 550, 265, 640);
  vignette.addColorStop(0, '#100d1400');
  vignette.addColorStop(1, '#090810a0');
  box(ctx, vignette, 0, 0, W, H);

  if (scene === 'failed' && run?.impact) {
    const { x, y, hazard } = run.impact;
    if (hazard && hazard.x !== undefined) {
      const left = hazard.x - camera;
      const width = hazard.width ?? (hazard.end - hazard.x);
      const top = hazard.top === undefined ? F - 2 : F - hazard.top;
      const height = hazard.y === undefined ? H - top : hazard.top - hazard.y;
      ctx.strokeStyle = '#ffe393';
      ctx.lineWidth = 3;
      ctx.strokeRect(left - 2, top - 2, width + 4, height + 2);
    }
    const py = Math.min(F + 42, F - y - 15);
    ctx.strokeStyle = '#fff3c0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x - camera, py, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - camera - 6, py - 6);
    ctx.lineTo(x - camera + 6, py + 6);
    ctx.moveTo(x - camera + 6, py - 6);
    ctx.lineTo(x - camera - 6, py + 6);
    ctx.stroke();
  }
}
