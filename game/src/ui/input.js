// Mouse and keyboard, mapped onto the fixed 1280x720 logical canvas however the window scales it.
// Clicks and key presses queue up and are drained once per frame by whoever owns the screen.

import { VIEW } from '../config.js';

export function createInput(canvas) {
  const state = { mouse: { x: -1, y: -1, moved: false }, clicks: [], keys: [] };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const offX = (rect.width - VIEW.width * scale) / 2;
    const offY = (rect.height - VIEW.height * scale) / 2;
    return { x: (event.clientX - rect.left - offX) / scale, y: (event.clientY - rect.top - offY) / scale };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.moved = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e);
    state.clicks.push({ x: p.x, y: p.y, button: e.button });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(k)) e.preventDefault();
    state.keys.push(k.length === 1 ? k.toLowerCase() : k);
  });

  return {
    state,
    drainClicks() {
      return state.clicks.splice(0);
    },
    drainKeys() {
      return state.keys.splice(0);
    },
    mouseMoved() {
      const moved = state.mouse.moved;
      state.mouse.moved = false;
      return moved;
    },
  };
}
