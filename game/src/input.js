// Keyboard and mouse input, read once a frame. Keys are tracked by their code so the
// game works the same on any layout; the mouse is mapped into the 1280x720 field.
import { FIELD } from './config.js';

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    clickX: 0,
    clickY: 0,
    interacted: false,
  };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
    input.interacted = true;
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clickX = p.x;
    input.clickY = p.y;
    input.clicked = true;
    input.interacted = true;
  });
  return input;
}

/** The farmer's movement direction from WASD or the arrow keys (-1, 0 or 1 each way). */
export function moveDirection(input) {
  const x = (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0)
    - (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0);
  const y = (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0)
    - (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0);
  return { x, y };
}

/** True once when a key was pressed since the last frame; the press is then consumed. */
export function wasPressed(input, code) {
  const hit = input.pressed.has(code);
  if (hit) input.pressed.delete(code);
  return hit;
}

/** Clear the frame's one-shot input (pressed keys and the click) after it has been read. */
export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
