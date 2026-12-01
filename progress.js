const KEY = 'nox-lume.project-grim.progress.v2';
const LEGACY_KEY = 'nox-lume.project-grim.progress.v1';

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
