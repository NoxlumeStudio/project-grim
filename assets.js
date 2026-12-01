// URLs resolve relative to this module. Empty slots use the Canvas or synthesized artwork.
export const assets = {
  actors: {},
  traps: {},
  backgrounds: {},
  foregrounds: {},
  effects: {},
  panels: {},
  audio: { music:{}, effects:{} },
};

const images = new Map();

export function paintAsset(ctx, entry, x, y, fallbackWidth, fallbackHeight, time = 0) {
  if (!entry?.src) return false;
  if (!images.has(entry.src)) {
    const image = new Image();
    image.src = new URL(entry.src, import.meta.url);
    images.set(entry.src, image);
  }
  const image = images.get(entry.src);
  if (!image.complete || !image.naturalWidth) return false;
  const frames = entry.frames ?? 1;
  const frame = Math.floor(time * (entry.fps ?? 10)) % frames;
  const sourceWidth = image.naturalWidth / frames;
  const width = entry.width ?? fallbackWidth;
  const height = entry.height ?? fallbackHeight;
  ctx.drawImage(image, frame * sourceWidth, 0, sourceWidth, image.naturalHeight,
    x - width * (entry.anchorX ?? 0), y - height * (entry.anchorY ?? 0), width, height);
  return true;
}
