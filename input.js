// Space, mouse and touch share a press/release latch across screen transitions.
export function bindInput(screen, buttons, press) {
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
    if (event.button !== 0) return;
    if (event.target?.closest?.('[data-ui-control]')) return;
    const scrollBox = event.target?.closest?.('[data-scroll-region]');
    if (scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 2) return;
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
  window.addEventListener('blur', () => held.clear());
  return {
    reset: () => held.clear(),
  };
}
