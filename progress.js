const KEY = 'nox-lume.project-grim.progress.v2';
const LEGACY_KEY = 'nox-lume.project-grim.progress.v1';
const SETTINGS_KEY = 'nox-lume.project-grim.settings.v1';

export const DEFAULT_SETTINGS = {
  bgmVolume: 0.45,
  sfxVolume: 0.55,
  muted: false,
  shake: true,
};

export function readSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const clamp01 = (v, fb) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fb);
    return {
      bgmVolume: clamp01(parsed?.bgmVolume, DEFAULT_SETTINGS.bgmVolume),
      sfxVolume: clamp01(parsed?.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      muted: typeof parsed?.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      shake: typeof parsed?.shake === 'boolean' ? parsed.shake : DEFAULT_SETTINGS.shake,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      bgmVolume: settings.bgmVolume,
      sfxVolume: settings.sfxVolume,
      muted: settings.muted,
      shake: settings.shake,
    }));
  } catch { /* settings remain active for current session */ }
}

export function readProgress(count) {
  let data;
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (raw) data = JSON.parse(raw);
  } catch { /* unavailable or invalid storage */ }

  const isStage = i => Number.isInteger(i) && i >= 0 && i < count;
  const cleared = Array.isArray(data?.cleared) ? [...new Set(data.cleared.filter(isStage))].sort((a, b) => a - b) : [];
  const firstUncleared = Array.from({ length: count }, (_, i) => i).find(i => !cleared.includes(i));
  const current = isStage(data?.current)
    ? data.current
    : isStage(data?.next)
      ? data.next
      : (firstUncleared ?? 0);
  const highestClearedNext = cleared.length ? Math.min(count - 1, Math.max(...cleared) + 1) : 0;
  const highest = Math.min(
    count - 1,
    Math.max(current, highestClearedNext, isStage(data?.highest) ? data.highest : 0),
  );
  return { cleared, current, next: current, highest };
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      cleared: data.cleared,
      current: data.current,
      highest: data.highest,
    }));
  } catch { /* progress remains usable for this session */ }
}

export function rememberCurrent(data, index, count) {
  if (!Number.isInteger(index) || index < 0 || index >= count) return;
  data.current = index;
  data.next = index;
  data.highest = Math.min(count - 1, Math.max(data.highest, index));
  save(data);
}

export function remember(data, index, count) {
  if (!data.cleared.includes(index)) {
    data.cleared.push(index);
    data.cleared.sort((a, b) => a - b);
  }
  const nextStage = index + 1 < count ? index + 1 : 0;
  data.current = nextStage;
  data.next = nextStage;
  data.highest = Math.min(count - 1, Math.max(data.highest, index, nextStage));
  save(data);
}
