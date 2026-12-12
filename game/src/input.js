// Keyboard and mouse: WASD/arrows walk tile to tile, clicking a corridor
// pathfinds there, R restarts the level, M mutes, Enter continues.

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
};

export function attachInput(canvas, handlers) {
  const held = new Set();

  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      held.add(event.code);
      handlers.onDirection(KEY_DIRS[event.code]);
      event.preventDefault();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyM") {
      handlers.onMute();
    } else if (event.code === "Enter" || event.code === "Space") {
      handlers.onContinue();
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    held.delete(event.code);
    // Keep walking in the most recent still-held direction.
    const still = [...held].reverse().find((code) => KEY_DIRS[code]);
    handlers.onDirection(still ? KEY_DIRS[still] : null);
  });

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClickTile(x, y);
  });

  return {
    heldDirection() {
      const still = [...held].reverse().find((code) => KEY_DIRS[code]);
      return still ? KEY_DIRS[still] : null;
    },
  };
}
