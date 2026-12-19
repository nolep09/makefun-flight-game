// Keyboard + mouse input for Skyhaven Courier.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, active: false };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) onAction(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => onAction('click'));
  const has = (...ks) => ks.some((k) => keys.has(k));
  return {
    get bank() {
      let v = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0);
      if (mouse.active && Math.abs(mouse.x - 0.5) > 0.14) v += (mouse.x - 0.5) * 1.7;
      return Math.max(-1, Math.min(1, v));
    },
    get pitch() {
      let v = (has('arrowdown') ? 1 : 0) - (has('arrowup') ? 1 : 0);
      if (mouse.active && Math.abs(mouse.y - 0.46) > 0.16) v += (0.46 - mouse.y) * 1.5;
      return Math.max(-1, Math.min(1, v));
    },
    get throttleUp() { return has('w'); },
    get throttleDown() { return has('s'); },
    get boost() { return keys.has('shift'); },
    get brake() { return keys.has(' '); },
  };
}
