const KEY = 'nox-lume.project-grim.progress.v1';

export function readProgress(count) {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(KEY));
  } catch { /* unavailable or invalid storage */ }
  const isStage = i => Number.isInteger(i) && i >= 0 && i < count;
  const cleared = Array.isArray(data?.cleared) ? [...new Set(data.cleared.filter(isStage))] : [];
  const next = Array.from({length:count}, (_,i)=>i).find(i=>!cleared.includes(i)) ?? 0;
  const highest = Math.max(next,...cleared,isStage(data?.highest)?data.highest:0);
  return {cleared,next,highest};
}

export function remember(data, index, count) {
  if (!data.cleared.includes(index)) data.cleared.push(index);
  data.next = Array.from({length:count},(_,i)=>i).find(i=>!data.cleared.includes(i)) ?? 0;
  data.highest = Math.max(data.highest,index,data.next);
  try { localStorage.setItem(KEY,JSON.stringify(data)); } catch { /* progress remains usable for this session */ }
}
