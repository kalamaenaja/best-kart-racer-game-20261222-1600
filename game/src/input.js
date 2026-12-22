// input.js — keyboard and mouse. Arrows/WASD drive, SHIFT or Z drifts, SPACE or X
// uses the item, mouse steers toward the pointer while held (and click uses item).
// Menus take arrows + enter, or a click on the painted buttons.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    steer: 0, throttle: 0, drift: false, useItem: false,
    pressed: new Set(), mouse: { x: 0, y: 0, down: false, clicked: false },
    anyKey: false,
  };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) { input.pressed.add(e.key.toLowerCase()); input.anyKey = true; }
    keys.add(e.key.toLowerCase());
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) / r.width * canvas.width;
    input.mouse.y = (e.clientY - r.top) / r.height * canvas.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) / r.width * canvas.width;
    input.mouse.y = (e.clientY - r.top) / r.height * canvas.height;
    input.mouse.down = true; input.mouse.clicked = true; input.anyKey = true;
  });
  addEventListener('pointerup', () => { input.mouse.down = false; });

  input.poll = (playerAngle, playerScreen) => {
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const up = keys.has('arrowup') || keys.has('w');
    const down = keys.has('arrowdown') || keys.has('s');
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    input.throttle = (up ? 1 : 0) - (down ? 1 : 0);
    input.drift = keys.has('shift') || keys.has('z') || keys.has('control');
    input.useItem = input.pressed.has(' ') || input.pressed.has('x');
    // mouse driving: hold and point where the kart should go
    if (input.mouse.down && playerScreen) {
      const dx = input.mouse.x - playerScreen.x, dy = input.mouse.y - playerScreen.y;
      if (Math.hypot(dx, dy) > 40) {
        let diff = Math.atan2(dy, dx) - playerAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        input.steer = Math.max(-1, Math.min(1, diff * 1.8));
        input.throttle = Math.abs(diff) > 2.4 ? -0.6 : 1;
        input.drift = Math.abs(diff) > 0.85;
      }
    }
    return input;
  };
  input.endFrame = () => { input.pressed.clear(); input.mouse.clicked = false; input.anyKey = false; };
  input.wasPressed = (key) => input.pressed.has(key);
  return input;
}
