// =============================================================================
// PROJECT GRIM Ver.7.0 — Asset & Formal Sprite Swap Registry
// URLs resolve relative to this module. Leave slots null/empty to use the
// procedural Western-cartoon Canvas artwork and Web Audio synthesizer.
//
// Drop-in formal sprite format:
//   {
//     src: './img/grim_run.png',   // image path relative to assets.js
//     width: 48, height: 56,       // optional draw size (defaults to slot fallback)
//     anchorX: 0.5, anchorY: 1,    // 0..1 normalized anchor (0.5, 1 = bottom-center feet)
//     pivotX: 0.5, pivotY: 0.5,    // optional rotation/scale pivot override
//     offsetX: 0, offsetY: 0,      // optional pixel offset
//     frames: 4, fps: 12,          // optional horizontal spritesheet strip
//     flipX: false,                // optional horizontal flip
//   }
//
// Multi-layer background format per theme:
//   backgrounds.tomb = {
//     far:  { src: './img/bg_tomb_far.png',  speed: 0.12, loop: true },
//     mid:  { src: './img/bg_tomb_mid.png',  speed: 0.34, loop: true },
//     near: { src: './img/bg_tomb_near.png', speed: 0.62, loop: true },
//   }
//   (A single entry { src: '...', speed: 0.3 } is also supported.)
// =============================================================================

export const assets = {
  // Actor sprites: actors[id] = { base?, run?, jump?, fall?, land?, hurt?, defeat?, clear?, death?, sack? }
  actors: {
    grim: { base: null, run: null, jump: null, fall: null, land: null, clear: null, death: null, sack: null },
  },
  // Trap sprites: traps[kind] = single entry OR state/part object (e.g. { base, lid, open, closed })
  traps: {},
  // Multi-layer parallax backgrounds by theme (tomb, jungle, crypt, wreck, palace, ice, lava, vault)
  backgrounds: {},
  // Optional fast foreground overlays by theme
  foregrounds: {},
  // Optional ground tile strip by theme
  ground: {},
  // Optional effect sprites by effect key
  effects: {},
  // Optional panel artwork (title, intro, cleared, failed, ending)
  panels: {},
  // Optional UI logo image ({ src, alt })
  ui: {
    logo: null,
  },
  // Optional formal audio files (keys match sound.js BGM themes / SFX names)
  audio: {
    music: {},
    effects: {},
    ambience: {},
  },
};

const images = new Map();

export function getLoadedImage(src) {
  if (!src) return null;
  if (!images.has(src)) {
    const image = new Image();
    image.src = new URL(src, import.meta.url);
    images.set(src, image);
  }
  const image = images.get(src);
  return image.complete && image.naturalWidth > 0 ? image : null;
}

export function hasAsset(entry) {
  return Boolean(entry?.src && getLoadedImage(entry.src));
}

/**
 * Resolves an actor pose entry with graceful fallback:
 *   exact state (run/jump/fall/land/hurt/defeat/clear/death) -> run -> base -> null
 */
export function resolveActorAsset(actorId, state = 'run') {
  const slot = assets.actors?.[actorId];
  if (!slot) return null;
  if (slot.src) return slot;
  const candidate = slot[state] || (state === 'fall' ? slot.jump : null) || (state === 'land' ? slot.run : null) || slot.run || slot.base;
  return candidate?.src ? candidate : null;
}

/**
 * Resolves a trap sprite entry (supports single sprite OR part/state map).
 */
export function resolveTrapAsset(kind, part = 'base') {
  const slot = assets.traps?.[kind];
  if (!slot) return null;
  if (slot.src) return part === 'base' ? slot : null;
  const candidate = slot[part] || (part !== 'base' ? null : slot.idle || slot.closed);
  return candidate?.src ? candidate : null;
}

/**
 * Draws an image or horizontal spritesheet with anchor, offset, rotation, scale & flip support.
 * Returns true if the formal image was loaded and drawn, false to trigger procedural fallback.
 */
export function paintAsset(ctx, entry, x, y, fallbackWidth, fallbackHeight, time = 0, opts = null) {
  if (!entry?.src) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const frames = Math.max(1, entry.frames ?? 1);
  const fps = opts?.fps ?? entry.fps ?? 10;
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * fps) % frames : 0;
  const sourceWidth = image.naturalWidth / frames;
  const width = (entry.width ?? fallbackWidth) * (entry.scale ?? 1);
  const height = (entry.height ?? fallbackHeight) * (entry.scale ?? 1);
  const anchorX = opts?.anchorX ?? entry.anchorX ?? 0;
  const anchorY = opts?.anchorY ?? entry.anchorY ?? 0;
  const offX = (entry.offsetX ?? 0) + (opts?.offsetX ?? 0);
  const offY = (entry.offsetY ?? 0) + (opts?.offsetY ?? 0);
  const rot = (entry.rotation ?? 0) + (opts?.rotation ?? 0);
  const scaleX = (opts?.scaleX ?? 1) * (entry.flipX || opts?.flipX ? -1 : 1);
  const scaleY = opts?.scaleY ?? 1;
  const alpha = (entry.alpha ?? 1) * (opts?.alpha ?? 1);

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x + offX, y + offY);
  if (rot) ctx.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.drawImage(
    image,
    frame * sourceWidth,
    0,
    sourceWidth,
    image.naturalHeight,
    -width * anchorX,
    -height * anchorY,
    width,
    height,
  );
  ctx.restore();
  return true;
}

/**
 * Draws a horizontally-looping parallax background layer seamlessly with zero seams or blank gaps.
 */
export function paintTiledLayer(ctx, entry, camera, defaultSpeed, viewW, viewH, floorY, time = 0) {
  if (!entry?.src) return false;
  const image = getLoadedImage(entry.src);
  if (!image) return false;

  const speed = entry.speed ?? defaultSpeed;
  const targetH = entry.height ?? (entry.fit === 'floor' ? floorY : viewH);
  const aspect = image.naturalWidth / Math.max(1, image.naturalHeight);
  const tileW = Math.max(32, Math.round((entry.width ?? targetH * aspect) * (entry.scale ?? 1)));
  const tileH = Math.max(16, Math.round(targetH * (entry.scale ?? 1)));
  const drawY = entry.y ?? (entry.fit === 'floor' ? floorY - tileH : 0);
  const shift = (((camera * speed) % tileW) + tileW) % tileW;
  const frames = Math.max(1, entry.frames ?? 1);
  const frame = frames > 1 ? Math.floor(Math.max(0, time) * (entry.fps ?? 6)) % frames : 0;
  const srcW = image.naturalWidth / frames;

  ctx.save();
  if (entry.alpha !== undefined && entry.alpha < 1) ctx.globalAlpha *= entry.alpha;
  for (let x = -shift - tileW; x < viewW + tileW; x += tileW) {
    ctx.drawImage(image, frame * srcW, 0, srcW, image.naturalHeight, Math.floor(x), drawY, tileW + 1, tileH);
  }
  ctx.restore();
  return true;
}
