// Keyboard and mouse: WASD / arrows walk cell by cell (held keys keep
// walking), a click on a corridor walks there along the open route, and
// Enter / R / M drive the panels, restart and sound.

const KEY_DIRECTIONS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
};

export function attachInput(canvas, handlers) {
  const held = [];

  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIRECTIONS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      handlers.onDirection(dir);
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.onConfirm();
    } else if (event.code === 'KeyR') {
      handlers.onRestart();
    } else if (event.code === 'KeyM') {
      handlers.onMute();
    }
  });

  window.addEventListener('keyup', (event) => {
    const dir = KEY_DIRECTIONS[event.code];
    if (dir) {
      const index = held.indexOf(dir);
      if (index >= 0) held.splice(index, 1);
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onClick(x, y);
  });

  return {
    // The most recently pressed direction still held, for smooth walking.
    heldDirection() {
      return held.length > 0 ? held[held.length - 1] : null;
    },
  };
}
