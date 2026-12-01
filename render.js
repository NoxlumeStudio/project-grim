import { PHYSICS } from './stages.js?v=20261202-3';
import { trapState, spawnerTelegraph, groundAt } from './engine.js?v=20261202-3';
import { assets, paintAsset } from './assets.js?v=20261202-3';

export const VIEW = { width: 1120, height: 520, floor: 400 };
const { width: W, height: H, floor: F } = VIEW;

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
  if (paintAsset(ctx, assets.backgrounds[stage.theme], 0, 0, W, H, time)) return;

  const glow = ctx.createRadialGradient(W * 0.71, 225, 0, W * 0.71, 225, 500);
  glow.addColorStop(0, gold + '52');
  glow.addColorStop(0.57, gold + '12');
  glow.addColorStop(1, dark + '00');
  box(ctx, glow, 0, 0, W, H);

  for (let i = -1; i < 8; i++) {
    const x = i * 226 - (((camera * 0.16) % 226 + 226) % 226);
    arch(ctx, dark + 'a6', x + 17, cover ? 47 : 78, 191, F);
    arch(ctx, stone + '63', x + 27, cover ? 62 : 92, 171, F);
    arch(ctx, dark + 'df', x + 34, cover ? 76 : 108, 157, F);
    box(ctx, stone + '64', x + 10, F - 39, 212, 8);
    box(ctx, dark + '5a', x + 4, F - 30, 225, 18);
  }

  const stagger = ((camera * 0.39) % 289 + 289) % 289;
  for (let i = -1; i < 6; i++) {
    const x = i * 289 - stagger;
    switch (stage.theme) {
      case 'jungle':
        polygon(ctx, dark + 'd9', [[x, 0], [x + 47, 0], [x + 57, 207], [x + 143, 410], [x + 7, 410], [x + 23, 172]]);
        for (let j = 0; j < 5; j++) circle(ctx, base + 'd0', x + 43 + j * 35, 52 + Math.sin(j + i) * 28, 43);
        break;
      case 'ice':
        polygon(ctx, stone + 'ac', [[x + 12, F], [x + 45, 263], [x + 77, 320], [x + 122, 192], [x + 159, F]]);
        polygon(ctx, gold + '68', [[x + 122, 192], [x + 109, F], [x + 159, F]]);
        polygon(ctx, dark + 'ef', [[x + 146, 0], [x + 238, 0], [x + 195, 151]]);
        break;
      case 'wreck':
        polygon(ctx, dark + 'de', [[x + 18, F], [x + 81, 235], [x + 268, 268], [x + 229, 329], [x + 135, F]]);
        box(ctx, stone + 'c9', x + 153, 116, 8, 177);
        polygon(ctx, stone + '87', [[x + 164, 118], [x + 248, 249], [x + 160, 232]]);
        break;
      default:
        box(ctx, stone + 'a8', x + 5, 122, 44, F);
        box(ctx, dark + 'a9', x + 10, 122, 9, F);
        box(ctx, gold + '60', x - 1, 125, 55, 6);
        box(ctx, gold + '55', x - 1, F - 34, 55, 5);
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
        } else {
          const symbol = stage.theme === 'crypt' ? '✦' : stage.theme === 'vault' ? '◇' : '◈';
          ctx.font = '48px Georgia';
          ctx.fillStyle = gold + '56';
          ctx.fillText(symbol, x + 112, 185);
        }
    }
    const torchX = x + stage.lane * 0.34;
    const torchY = 271;
    const aura = ctx.createRadialGradient(torchX, torchY, 0, torchX, torchY, 86);
    aura.addColorStop(0, gold + '56');
    aura.addColorStop(1, gold + '00');
    box(ctx, aura, torchX - 86, torchY - 86, 172, 172);
    polygon(ctx, stone, [[torchX - 8, torchY + 6], [torchX + 8, torchY + 6], [torchX + 3, torchY + 23], [torchX - 3, torchY + 23]]);
    const lick = Math.sin(time * 10 + i) * 4;
    polygon(ctx, gold, [[torchX - 6, torchY + 5], [torchX - 7, torchY - 4], [torchX + lick, torchY - 19], [torchX + 7, torchY - 4], [torchX + 5, torchY + 5]]);
    circle(ctx, '#ffe2a1', torchX, torchY, 3);
  }

  for (let i = 0; i < 50; i++) {
    const x = (((i * 137 + 79 - camera * ((i % 3) + 1) * 0.064 - time * (5 + (i % 4))) % W) + W) % W;
    const y = ((i * 73) % 390) + 36 + 4 * Math.sin(time + i);
    circle(ctx, gold + (i % 3 ? '54' : '91'), x, y, i % 4 === 0 ? 1.6 : 0.8);
  }
}

function titleMotif(ctx, stage, time) {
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
    ctx.rotate((i * Math.PI) / 20);
    box(ctx, c + '9b', -1, -145, 2, i % 5 === 0 ? 16 : 5);
    ctx.restore();
  }
  arch(ctx, '#13151bdd', -75, -120, 150, 246);
  arch(ctx, '#846b4f', -65, -108, 130, 231);
  arch(ctx, '#211a27', -61, -101, 122, 228);
  polygon(ctx, '#76502f', [[-65, 106], [-61, -11], [-49, -66], [-26, -90], [0, -96], [26, -90], [49, -66], [61, -11], [65, 106]]);
  polygon(ctx, '#2a232d', [[-49, 96], [-47, -14], [-33, -66], [0, -88], [33, -66], [47, -14], [49, 96]]);
  ctx.save();
  ctx.translate(0, -16 + 5 * Math.sin(time * 2));
  polygon(ctx, '#f5d18d', [[0, -34], [25, -13], [20, 14], [0, 33], [-20, 14], [-25, -13]]);
  polygon(ctx, '#8e623d', [[0, -27], [13, -10], [10, 13], [0, 24], [-10, 13], [-13, -10]]);
  polygon(ctx, '#58a89b', [[0, -17], [8, -6], [4, 13], [0, 18], [-4, 13], [-8, -6]]);
  ctx.restore();
  ctx.restore();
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
    : col.style === 'deck'
      ? ['#7f5036', '#d69963', '#2e1a12']
      : ['#6b5a55', '#d6b28a', '#241c24'];

  box(ctx, palette[2], x, top + 14, w, 10);
  box(ctx, palette[0], x, top, w, 16);
  box(ctx, palette[1], x, top, w, 4);

  // Tile / plank joints & warning fractures
  const segs = Math.max(3, Math.round(w / 24));
  const sw = w / segs;
  ctx.strokeStyle = col.state === 'cracking' ? '#ffdd77' : '#18111c';
  ctx.lineWidth = col.state === 'cracking' ? 2.2 : 1.5;
  for (let i = 1; i < segs; i++) {
    const sx = x + i * sw;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx - 3, top + 8);
    ctx.lineTo(sx + 2, top + 16);
    ctx.stroke();
  }

  // Danger glow strip when cracking
  if (col.state === 'cracking') {
    const remain = Math.max(0, (col.collapseTick - tick) / Math.max(1, col.delayTicks));
    box(ctx, '#ff6d59', x, top + 16, w * (1 - remain), 4);
    for (let i = 0; i < 4; i++) {
      const dx = x + ((i * 31 + tick * 3) % Math.max(10, w));
      const dy = top + 18 + ((tick * 4 + i * 17) % 34);
      box(ctx, palette[1], dx, dy, 4, 4);
    }
  } else {
    // Subtle downward fracture arrow hint so players recognize collapsible floors
    const mid = x + w / 2;
    polygon(ctx, '#ffe299b0', [[mid - 6, top + 7], [mid + 6, top + 7], [mid, top + 13]]);
  }
}

function drawSpring(ctx, sp, camera, tick, flashTick) {
  if (sp.x + sp.width < camera - 10 || sp.x > camera + W + 10) return;
  const x = sp.x - camera;
  const base = F - (sp.level ?? 0);
  const age = flashTick !== undefined ? tick - flashTick : 999;
  const stretch = age < 18 ? Math.sin((age / 18) * Math.PI) * 14 : 0;
  const h = 11 + stretch;

  // Base plate
  box(ctx, '#2a1c36', x, base - 5, sp.width, 6);
  // Coils
  ctx.strokeStyle = '#d6b6ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 5, base - 4);
  ctx.lineTo(x + sp.width - 5, base - 4 - h * 0.45);
  ctx.lineTo(x + 5, base - 4 - h * 0.85);
  ctx.stroke();
  // Top glowing bounce cap
  box(ctx, '#1a0f24', x - 2, base - h - 7, sp.width + 4, 8);
  box(ctx, age < 18 ? '#fff2aa' : '#9c6bff', x - 1, base - h - 6, sp.width + 2, 6);
  // Upward chevron
  const mid = x + sp.width / 2;
  polygon(ctx, '#fff6cc', [[mid - 6, base - h - 10], [mid, base - h - 17], [mid + 6, base - h - 10]]);
}

function drawSpawnerTelegraphs(ctx, stage, camera, tick, time) {
  for (const sp of stage.spawners ?? []) {
    const tel = spawnerTelegraph(sp, tick);
    if (!tel) continue;

    const p = tel.progress;
    const pulse = 0.55 + 0.45 * Math.sin(time * 28);

    if (sp.motion === 'drop') {
      const sx = sp.originX - camera;
      if (sx + sp.width < -40 || sx > W + 40) continue;
      const cx = sx + sp.width / 2;
      const g = groundAt(stage, sp.originX + sp.width / 2);
      const floorY = F - (g?.level ?? 0);

      // Vertical dust / danger line
      ctx.save();
      ctx.strokeStyle = `rgba(255, 198, 120, ${0.22 + p * 0.42})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx, floorY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Growing impact shadow on floor
      const rx = (sp.width * 0.45 + 6) * (0.45 + 0.55 * p);
      ctx.fillStyle = `rgba(255, 92, 72, ${0.25 + p * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(cx, floorY - 1, rx, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe29c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Trembling object up high before release
      const jitter = Math.sin(tick * 2.2) * (1 + p * 3);
      const topY = Math.max(14, F - sp.y);
      drawProjectileShape(ctx, { ...sp, angle: 0 }, sx + jitter, topY, sp.width, sp.height, time);
      ctx.restore();
    } else if (sp.motion === 'horizontal' || sp.motion === 'roller' || sp.motion === 'bounce') {
      const sy = F - (sp.y + sp.height / 2);
      const sx = Math.min(W - 22, sp.originX - camera);
      if (sx < -40) continue;

      // Sightline dash for horizontal projectiles
      if (sp.motion === 'horizontal') {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 170, 110, ${(0.18 + p * 0.35) * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.moveTo(Math.max(0, sx - 440), sy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Launcher / right-edge incoming warning badge
      const badgeX = Math.min(W - 28, Math.max(40, sx));
      const badgeY = Math.max(54, Math.min(F - 18, sy));
      ctx.save();
      circle(ctx, '#22121ee0', badgeX, badgeY, 15, p > 0.65 ? '#ff7d66' : '#ffd882', 2.5);
      ctx.fillStyle = '#fff0be';
      ctx.font = '900 15px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', badgeX, badgeY + 1);
      // Left-pointing incoming chevron
      polygon(ctx, '#ffbd7a', [[badgeX - 18, badgeY], [badgeX - 11, badgeY - 6], [badgeX - 11, badgeY + 6]]);
      ctx.restore();
    }
  }
}

function drawProjectileShape(ctx, p, x, y, w, h, time) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (paintAsset(ctx, assets.traps[p.style], x, y, w, h, time)) return;

  ctx.save();
  switch (p.style) {
    case 'arrow':
    case 'poisonArrow': {
      const poison = p.style === 'poisonArrow';
      const shaft = poison ? '#7be67c' : '#f2c985';
      const tip = poison ? '#c8ff8c' : '#fff2cf';
      box(ctx, '#1b111c', x + 4, cy - 3.5, w - 4, 7);
      box(ctx, shaft, x + 5, cy - 2, w - 7, 4);
      // Pointing left
      polygon(ctx, tip, [[x - 2, cy], [x + 11, cy - 6], [x + 11, cy + 6]], '#1b111c', 1.8);
      // Fletching on right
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
      break;
    }

    case 'spear': {
      box(ctx, '#1b111c', x + 6, cy - 4, w - 6, 8);
      box(ctx, '#d9a464', x + 7, cy - 2.5, w - 8, 5);
      polygon(ctx, '#eef4ff', [[x - 4, cy], [x + 15, cy - 7], [x + 15, cy + 7]], '#1b111c', 2);
      // Crimson tassel
      polygon(ctx, '#e84855', [[x + 14, cy + 2], [x + 26, cy + 10], [x + 22, cy + 2]]);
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
      // Iron rivets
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
      // Trail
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
      circle(ctx, '#d4f1ff', 0, 0, r, '#244763', 2.4);
      circle(ctx, '#ffffff', -r * 0.25, -r * 0.28, r * 0.44);
      circle(ctx, '#9ad3ee', r * 0.28, r * 0.28, r * 0.24);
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
      polygon(ctx, '#bceeff', [
        [x + 2, y], [x + w - 2, y], [cx, y + h],
      ], '#18374d', 2.2);
      polygon(ctx, '#ffffffcc', [[x + 6, y + 2], [cx, y + 2], [cx - 1, y + h * 0.72]]);
      break;
    }

    case 'statue': {
      box(ctx, '#1b131d', x - 1, y - 1, w + 2, h + 2);
      box(ctx, '#9c8c84', x + 1, y + 1, w - 2, h - 2);
      box(ctx, '#c7b8ab', x + 3, y + 3, w - 6, 8);
      // Angry statue eyes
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
    if (x + p.width < -60 || x > W + 60) continue;

    // Ground shadow for bouncing & rolling objects
    if (p.motion === 'bounce' || p.motion === 'roller') {
      const g = groundAt(stage, p.x + p.width / 2, run);
      if (g) {
        const alt = Math.max(0, p.y - g.level);
        const factor = Math.max(0.28, 1 - alt / 160);
        ctx.fillStyle = `rgba(10, 6, 16, ${0.5 * factor})`;
        ctx.beginPath();
        ctx.ellipse(x + p.width / 2, F - g.level + 1, (p.width * 0.45) * factor, 4 * factor, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawProjectileShape(ctx, p, x, y, p.width, p.height, time);
  }
}

function course(ctx, stage, run, camera, tick, time) {
  const [, base, gold, stone] = stage.color;

  // 1. Pits
  for (const pit of stage.pits) {
    if (pit.end < camera || pit.x > camera + W) continue;
    const x = pit.x - camera;
    const w = pit.end - pit.x;
    box(ctx, '#0b0b14', x, F, w, H - F);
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

  // 2. Solid Land
  for (const p of stage.land) {
    if (p.end < camera || p.x > camera + W) continue;
    const x = Math.max(-5, p.x - camera);
    const end = Math.min(W + 5, p.end - camera);
    const top = F - p.level;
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

  // 3. Collapsing Floors
  for (const col of run?.collapsibles ?? stage.collapsibles ?? []) {
    drawCollapsible(ctx, col, camera, tick);
  }

  // 4. Spring Pads
  for (const sp of stage.springs ?? []) {
    drawSpring(ctx, sp, camera, tick, run?.springFlash?.get(sp.id));
  }

  // 5. Static, Periodic, Oscillating Hazards
  for (const trap of stage.hazards) {
    const reachX = trap.kind === 'pendulum'
      ? [trap.pivotX - trap.length - 40, trap.pivotX + trap.length + 40]
      : [trap.x - (trap.moveX ?? 0) - 20, trap.x + trap.width + (trap.moveX ?? 0) + 20];
    if (reachX[1] < camera || reachX[0] > camera + W) continue;

    const st = trapState(trap, tick);
    const active = st.active;
    const warning = st.warning;

    // Stone Pillar Press
    if (trap.kind === 'press') {
      const x = trap.x - camera;
      const w = trap.width;
      const topY = F - st.ceilTop;
      const botY = F - st.curY;
      const h = Math.max(12, botY - topY);
      const jitter = warning ? Math.sin(tick * 2.4) * 3 : 0;

      // Ground impact zone guide
      ctx.strokeStyle = warning || active?.slamming ? '#ffaa66aa' : '#a8969e44';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(x + 2, botY, w - 4, Math.max(0, F - botY));
      ctx.setLineDash([]);

      // Pillar shaft & heavy stone head
      box(ctx, '#1a121d', x + jitter - 2, topY, w + 4, h + 2);
      box(ctx, '#6c5a61', x + jitter, topY, w, h);
      box(ctx, '#99827e', x + jitter + 4, topY, w - 8, h - 10);
      box(ctx, warning ? '#ffd670' : '#d69766', x + jitter, botY - 10, w, 10);
      // Warning glow bar
      if (warning) {
        box(ctx, '#ffe48f', x, F - 5, w * st.progress, 4);
      }
      continue;
    }

    // Swinging Pendulum (Axe / Ship Rigging)
    if (trap.kind === 'pendulum') {
      const px = trap.pivotX - camera;
      const py = F - trap.pivotY;
      const cx = st.cx - camera;
      const cy = F - st.cy;

      // Subtle dotted swing arc
      ctx.save();
      ctx.strokeStyle = '#ffcb8838';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(px, py, trap.length, Math.PI / 2 - trap.maxAngle, Math.PI / 2 + trap.maxAngle);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pivot & chain
      circle(ctx, '#4f3f52', px, py, 7, '#18101c', 2);
      ctx.strokeStyle = trap.style === 'rigging' ? '#c99b66' : '#a9a2b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Axe / Rigging Head
      ctx.translate(cx, cy);
      ctx.rotate(-st.angle);
      if (trap.style === 'rigging') {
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

    // Carnivorous Plant (Chomp)
    if (trap.kind === 'chomp') {
      const x = trap.x - camera;
      const w = trap.width;
      const baseY = F - (trap.baseY ?? 0);
      const h = st.h;
      const cx = x + w / 2;

      // Stem & base leaves
      box(ctx, '#265c3b', cx - 5, baseY - h + 10, 10, Math.max(4, h - 10));
      polygon(ctx, '#387d4c', [[x - 4, baseY], [cx, baseY - 10], [x + w + 4, baseY]], '#132418', 1.8);

      // Jaws
      const headY = baseY - h + 12;
      const jawOpen = st.ext;
      const jitter = warning ? Math.sin(tick * 2.5) * 2.5 : 0;
      ctx.save();
      ctx.translate(cx + jitter, headY);
      circle(ctx, active ? '#cf4362' : warning ? '#c46c56' : '#589e5c', 0, 0, 14 + jawOpen * 4, '#18101c', 2.2);
      if (active) {
        // Open mouth & cream fangs
        circle(ctx, '#471225', 0, -2, 10);
        for (let t = -8; t <= 8; t += 5) {
          polygon(ctx, '#fff4d4', [[t - 2, -10], [t + 2, -10], [t, -3]]);
          polygon(ctx, '#fff4d4', [[t - 2, 6], [t + 2, 6], [t, 0]]);
        }
      } else if (warning) {
        box(ctx, '#ffdf78', -w / 2, baseY - headY - 4, w * st.progress, 3);
      }
      ctx.restore();
      continue;
    }

    // Erupting Fire Pillar (Flame)
    if (trap.kind === 'flame') {
      const x = trap.x - camera;
      const w = trap.width;
      const baseY = F - (trap.baseY ?? 0);
      // Volcanic vent
      box(ctx, '#3b1e28', x - 4, baseY - 6, w + 8, 8);
      box(ctx, warning || active ? '#ff9d47' : '#85403d', x, baseY - 6, w, 4);

      if (warning) {
        box(ctx, '#ffe27a', x, baseY - 12, w * st.progress, 4);
        for (let i = 0; i < 3; i++) {
          const ex = x + 6 + ((i * 13 + tick * 2) % Math.max(8, w - 12));
          const ey = baseY - 8 - ((tick * 3 + i * 11) % 26);
          circle(ctx, '#ffb85c', ex, ey, 3);
        }
      }
      if (active) {
        const h = st.h;
        const grad = ctx.createLinearGradient(0, baseY - h, 0, baseY);
        grad.addColorStop(0, '#fff4b8');
        grad.addColorStop(0.45, '#ff8b38');
        grad.addColorStop(1, '#d63333');
        box(ctx, grad, x + 2, baseY - h, w - 4, h);
        // Flickering flame tip
        const sway = Math.sin(time * 24) * 5;
        polygon(ctx, '#ffe58c', [[x + 2, baseY - h + 6], [x + w / 2 + sway, baseY - h - 14], [x + w - 2, baseY - h + 6]]);
        box(ctx, '#fffbe0aa', x + w * 0.3, baseY - h + 8, w * 0.4, Math.max(0, h - 8));
      }
      continue;
    }

    // Existing & Enhanced Static/Periodic Traps (roof, blade, spike, pulse, low, wall)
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
      if (warning) {
        box(ctx, '#ffdf8c', x, y + 6, w * st.progress, 3);
      }
      continue;
    }

    if (active && paintAsset(ctx, assets.traps[trap.kind], x, y, w, h, time)) continue;

    if (r.kind === 'roof' || r.kind === 'spike' || r.kind === 'pulse') {
      const isRoof = r.kind === 'roof';
      const isPulse = r.kind === 'pulse';
      const teeth = Math.max(2, Math.ceil(w / (isRoof ? 17 : 12)));
      if (isRoof) box(ctx, stone, x, y - 6, w, 10);
      else box(ctx, isPulse ? '#e9bb76' : '#a86459', x, F - r.y - 4, w, 4);

      if (isPulse) {
        const lamp = active ? '#fff0aa' : warning && Math.floor(tick / 6) % 2 === 0 ? '#fff0aa' : '#dda36e';
        box(ctx, '#3a2336', x - 5, y + h - 8, w + 10, 14);
        box(ctx, lamp, x - 5, y + h - 8, w + 10, 3);
        for (let lx = x + 3; lx < x + w; lx += 12) box(ctx, lamp, lx, y + h - 4, 5, 5);
        if (warning) box(ctx, '#ffdc7d', x, y + h - 12, w * st.progress, 3);
      }

      if (!isPulse || active) {
        for (let j = 0; j < teeth; j++) {
          const a = x + (j * w) / teeth;
          const b = x + ((j + 1) * w) / teeth;
          const m = (a + b) / 2;
          const points = isRoof ? [[a, y], [b, y], [m, y + h]] : [[a, y + h], [b, y + h], [m, y]];
          polygon(ctx, '#f19776', points, '#1e101c', 1.4);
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
      // Elevated Step Wall — bright readable ledge highlight & takeoff chevron (Section 33)
      box(ctx, '#fff6cc', x - 3, y - 2, 5, h + 3);
      box(ctx, '#fff6cc', x - 3, y - 2, w + 6, 4);
      for (let i = 5; i < h - 2; i += 7) box(ctx, '#eeaf79', x + 3, y + i, w - 3, 3);
      polygon(ctx, '#ffe899bb', [[x - 16, y + h - 4], [x - 8, y + h - 14], [x - 8, y + h - 4]]);
    }
  }

  // 6. Spawner Telegraphs & Active Projectiles
  drawSpawnerTelegraphs(ctx, stage, camera, tick, time);
  drawProjectiles(ctx, stage, run, camera, time);

  // 7. Exit Arch
  const gx = stage.goal - camera;
  if (gx >= -120 && gx < W + 20) {
    arch(ctx, gold, gx - 22, F - 150, 86, 150);
    arch(ctx, base, gx - 17, F - 143, 76, 143);
    box(ctx, gold, gx, F - 139, 3, 139);
    ctx.fillStyle = '#ffdda2';
    ctx.font = 'bold 15px system-ui';
    ctx.fillText('出口', gx + 10, F - 91);
  }
}

function paintActor(ctx, body, camera, time, tick, deadCount) {
  const isHurt = !body.isHero && tick < body.hurtUntilTick;
  const isGhost = !body.isHero && (body.recovering || tick < body.ghostUntilTick);
  const hurtJolt = isHurt ? Math.sin(tick * 2.6) * 3 : 0;

  const x = body.x - camera + hurtJolt;
  const y = F - body.y;
  const color = body.color;
  const phase = time * 20 + (body.gap ?? 0) / 34;
  const state = body.grounded ? 'run' : body.vy > 0 ? 'jump' : 'fall';
  const settle = Math.max(0, 1 - (time - body.landed / PHYSICS.hz) * 10);
  const motion = body.grounded ? Math.sin(phase) * 3 : 0;

  ctx.save();
  ctx.translate(x, y);
  if (isGhost) {
    ctx.globalAlpha = 0.58;
    // Spectral mist underneath recovering enemy
    for (let i = 0; i < 3; i++) {
      const mx = Math.sin(time * 12 + i * 2) * 9;
      const my = -4 + i * 4;
      circle(ctx, '#a6f0ff88', mx, my, 6 - i);
    }
  }

  if (!paintAsset(ctx, assets.actors[body.id]?.[settle > 0.2 ? 'land' : state], 0, 0, 42, 52, time)) {
    circle(ctx, '#d3bc9770', -7 - Math.abs(motion) * 4, 1, body.grounded ? 2 : 0);
    const stride = body.grounded ? Math.sin(phase) * 8 : -5;
    ctx.strokeStyle = body.look === 'grim' ? '#ae8062' : isHurt ? '#ff6474' : color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 4, -12 + settle * 2);
      ctx.lineTo(dir * 4 + stride * dir * 0.65, -6);
      ctx.lineTo(dir * 4 + stride * dir, -(body.grounded ? 1 + Math.max(0, stride * dir * 0.55) : 4));
      ctx.stroke();
    }
    if (body.look === 'grim') {
      polygon(ctx, '#5e3c3c', [[-10, -25], [-22, -22], [-23, -11], [-16, -7], [-8, -10]], '#1a1118', 1.8);
      polygon(ctx, '#d69a51', [[-13, -24], [-20, -21], [-20, -12], [-12, -10]]);
      box(ctx, '#5e3c3c', -16, -20, 7, 2);
    }
    const bob = settle * 2 - (body.grounded ? (1 + Math.sin(phase * 2)) * (body.look === 'talisman' ? 1.4 : 0.65) : 0);
    ctx.translate(0, bob);

    const bodyFill = isHurt ? '#ff4d63' : body.look === 'grim' ? '#cc8b59' : '#403449';
    polygon(ctx, bodyFill, [[-8, -29], [5, -27], [11, -17], [7, -10], [-8, -10], [-11, -19]], '#160e19', 2);
    box(ctx, isHurt ? '#ffd1d6' : color, -6, -19, 13, 5);

    if (body.look === 'wrap') {
      for (let i = 0; i < 3; i++) box(ctx, isHurt ? '#ffe0e4' : color, -8, -26 + i * 6, 14, 2);
    }
    if (body.look === 'headless') {
      circle(ctx, isHurt ? '#ff7d8d' : color, 9, -19, 8, '#160e19', 2);
      box(ctx, '#2b202c', 10, -21, 4, 3);
    } else {
      circle(ctx, '#1b1220', 2, -31, 10.5);
      circle(ctx, isHurt ? '#ff7d8d' : body.look === 'grim' ? '#e3a473' : color, 3, -31, 8.2);
      if (body.look === 'grim') {
        box(ctx, '#46303b', -6, -43, 17, 7);
        box(ctx, '#765241', -10, -37, 25, 4);
        box(ctx, '#241f28', 7, -32, 4, 2);
        box(ctx, '#312631', 7, -26, 6, 2);
      } else {
        box(ctx, '#2b2130', 3, -33, 4, 3);
        box(ctx, '#2b2130', 10, -33, 2, 3);
        box(ctx, isHurt ? '#ffffff' : '#ffe3a1', 4, -33, 2, 1);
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
    if (body.look === 'talisman') box(ctx, '#e9c976', 9, -39, 4, 16);

    ctx.strokeStyle = isHurt ? '#ff8e9b' : color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(5, -24);
    ctx.lineTo(10, -20);
    ctx.lineTo(12 + Math.cos(phase) * 3, -24 + (body.grounded ? 0 : -5));
    ctx.stroke();

    if (body.look === 'grim') {
      polygon(ctx, '#ffd89c', [[-4, -53], [4, -53], [0, -48]]);
    }
  }

  // Red flash ring on hit
  if (isHurt) {
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#ff5c72';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(2, -22, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // HP Hearts overhead for living dead enemies (Section 04 & 30)
  if (!body.isHero && body.maxHp > 0) {
    const compact = deadCount >= 6;
    const heartSize = compact ? 7.2 : 8.8;
    const spacing = compact ? 10.5 : 13;
    const totalW = (body.maxHp - 1) * spacing;
    const baseY = y - (body.look === 'crown' || body.look === 'horn' ? 58 : 54);
    for (let i = 0; i < body.maxHp; i++) {
      drawHeart(ctx, x - totalW / 2 + i * spacing, baseY, heartSize, i < body.hp);
    }
  }
}

function drawEffects(ctx, camera, now, effects) {
  for (const e of effects) {
    const age = now - e.at;
    const maxAge = e.type === 'curse' ? 0.24 : e.type === 'corpse' ? 0.78 : e.type === 'heartBreak' ? 0.56 : 0.55;
    if (age < 0 || age > maxAge) continue;

    ctx.save();
    const px = e.x - camera;
    const py = F - e.y - 19;

    if (e.type === 'curse') {
      ctx.globalAlpha = Math.max(0, 1 - age / 0.24);
      ctx.strokeStyle = '#cfa5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 13, 7 + age * 62, 3 + age * 25, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (e.type === 'heartBreak') {
      const alpha = Math.max(0, 1 - age / maxAge);
      ctx.globalAlpha = alpha;
      const topY = F - e.y - 54;
      const spread = age * 46;
      const fall = age * age * 140;
      // Split broken heart halves
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(px + side * (4 + spread), topY - age * 22 + fall);
        ctx.rotate(side * age * 5.2);
        polygon(ctx, '#ff4d6d', [[0, -5], [side * 6, -3], [side * 4, 4], [0, 6]], '#1a0c16', 1.4);
        ctx.restore();
      }
      // Impact ring & -1 label
      ctx.strokeStyle = '#ffd1dc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 8 + age * 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff0f2';
      ctx.font = '900 16px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('-1', px, topY - 12 - age * 26);
      ctx.restore();
      continue;
    }

    if (e.type === 'corpse') {
      const alpha = Math.max(0, 1 - Math.max(0, age - 0.35) / 0.43);
      ctx.globalAlpha = alpha;
      // Knockback arc + cartoon tumble spin + pop scale (Section 08)
      const dx = -age * 165;
      const dy = -age * 210 + age * age * 460;
      const scale = age < 0.12 ? 1 + age * 2.4 : Math.max(0.55, 1.28 - age * 0.75);
      ctx.translate(px + dx, py + dy);
      ctx.rotate(-age * 9.5);
      ctx.scale(scale, scale);

      if (!paintAsset(ctx, assets.actors[e.actorId]?.defeat, -20, -24, 42, 48, age)) {
        // Cartoon knockback silhouette with X-eyes!
        circle(ctx, e.color || '#ffe4b5', 0, -6, 11, '#180f1c', 2.4);
        polygon(ctx, '#3e2d47', [[-9, 4], [9, 4], [12, 18], [-12, 18]], '#180f1c', 2);
        ctx.strokeStyle = '#180f1c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-6, -10); ctx.lineTo(-1, -5);
        ctx.moveTo(-1, -10); ctx.lineTo(-6, -5);
        ctx.moveTo(2, -10); ctx.lineTo(7, -5);
        ctx.moveTo(7, -10); ctx.lineTo(2, -5);
        ctx.stroke();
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

export function draw(ctx, stage, run, scene, now, effects) {
  const cover = scene === 'title' || scene === 'ending';
  const worldTime = run ? run.tick / PHYSICS.hz : 0;
  const tick = run?.tick ?? 0;
  const camera = (run?.hero.x ?? 0) - stage.lane;

  backdrop(ctx, stage, camera, cover ? now : worldTime, cover);
  if (cover) {
    titleMotif(ctx, stage, now);
  } else {
    course(ctx, stage, run, camera, tick, worldTime);
    if (run) {
      const stripe = stage.color[2] + '4c';
      for (let i = 0; i < 10; i++) {
        const shift = (worldTime * (110 + i * 9) + i * 67) % W;
        box(ctx, stripe, W - shift, F + 18 + i * 4, 16 + i * 3, 1);
      }
      const deadCount = run.dead?.length ?? 0;
      for (const body of [...run.actors].reverse()) {
        if (body.alive) paintActor(ctx, body, camera, worldTime, tick, deadCount);
      }
    }
  }

  drawEffects(ctx, camera, now, effects);
  paintAsset(ctx, assets.foregrounds[stage.theme], 0, 0, W, H, worldTime);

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
