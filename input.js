// Space, mouse and touch share a press/release latch across screen transitions
// and convert scaled display coordinates cleanly into logical 1120x520 space.
export function clientToLogical(screen, clientX, clientY, logicalWidth = 1120, logicalHeight = 520) {
  const rect = screen.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * logicalWidth,
    y: ((clientY - rect.top) / rect.height) * logicalHeight,
  };
}

export function bindInput(screen, buttons, press, logicalSize = { width: 1120, height: 520 }) {
  const held = new Set();
  const begin = id => {
    if (held.has(id)) return;
    held.add(id);
    if (held.size === 1) press();
  };
  window.addEventListener('keydown', event => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (!event.repeat) begin('space');
  });
  window.addEventListener('keyup', event => {
    if (event.code === 'Space') held.delete('space');
  });
  screen.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.isPrimary === false) return;
    if (event.target?.closest?.('[data-ui-control]')) return;
    const scrollBox = event.target?.closest?.('[data-scroll-region]');
    if (scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 2) return;
    const pt = clientToLogical(screen, event.clientX, event.clientY, logicalSize.width, logicalSize.height);
    if (pt && (pt.x < -1 || pt.x > logicalSize.width + 1 || pt.y < -1 || pt.y > logicalSize.height + 1)) {
      return;
    }
    event.preventDefault();
    screen.setPointerCapture?.(event.pointerId);
    begin(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    screen.addEventListener(type, event => held.delete(event.pointerId));
  }
  for (const button of buttons) {
    button.addEventListener('click', event => {
      if (event.detail === 0 && !held.size) press();
    });
  }
  const clearHeld = () => held.clear();
  window.addEventListener('blur', clearHeld);
  window.addEventListener('orientationchange', clearHeld);
  document.addEventListener('fullscreenchange', clearHeld);
  document.addEventListener('webkitfullscreenchange', clearHeld);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeld();
  });
  return {
    reset: clearHeld,
  };
}
