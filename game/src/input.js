// PETIR SENJA — input.js
// One job: keyboard + mouse, turned into game actions.
// WASD/arrows move, Space pass, X or click shoot (toward the mouse),
// Shift sprint, E special shot, Enter start, R restart, P pause.

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 360, down: false, clicked: false, cx: 0, cy: 0 },
    pressed: new Set(), // edge-triggered keys, consumed by the loop
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.toLowerCase());
    input.keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.cx = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.cy = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  return input;
}

export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const d = Math.hypot(x, y) || 1;
  return { x: x / d, y: y / d, active: x !== 0 || y !== 0 };
}

export function consumePress(input, key) {
  const k = key.toLowerCase();
  if (input.pressed.has(k)) { input.pressed.delete(k); return true; }
  return false;
}

export function clearPresses(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
