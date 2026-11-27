// Keyboard + mouse + touch input, in logical playfield coordinates. The game reads
// this each frame; nothing here knows about rules or drawing.
import { FIELD } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let pointer = { x: FIELD.width / 2, y: FIELD.height / 2, down: false, active: false };
  let pointerSeen = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => { keys.clear(); pointer.down = false; });

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointer = { ...toLogical(event.clientX, event.clientY), down: true, active: true };
    pointerSeen = true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointer.down) return;
    pointer = { ...toLogical(event.clientX, event.clientY), down: true, active: true };
    pointerSeen = true;
  });
  canvas.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('pointercancel', () => { pointer.down = false; });

  return {
    /** Held direction from arrows/WASD, each component in -1..1. */
    moveVector() {
      const left = keys.has('ArrowLeft') || keys.has('a');
      const right = keys.has('ArrowRight') || keys.has('d');
      const up = keys.has('ArrowUp') || keys.has('w');
      const down = keys.has('ArrowDown') || keys.has('s');
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    pointer() { return pointer; },
    pointerUsed() { return pointerSeen; },
    /** True once for a key pressed since the last frame; call after reading. */
    wasPressed(name) { return pressed.has(name); },
    isDown(name) { return keys.has(name); },
    dashHeld() { return keys.has(' ') || keys.has('Shift'); },
    endFrame() { pressed.clear(); },
  };
}
