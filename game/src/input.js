// Ember Clash — keyboard and mouse input. Two players share one keyboard:
// P1 on A/D/W/S + F/G/H, P2 on the arrow keys + J/K/L. Holding the down key guards;
// pressing kick while guarding throws a low sweep. The mouse runs the menus and
// the pause / rematch buttons. Every press is edge-triggered and consumed once.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', guard: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', guard: 'ArrowDown',
  jab: 'KeyJ', kick: 'KeyK', special: 'KeyL',
};
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let click = null;
  let mouse = { x: 0, y: 0 };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    down.add(event.code);
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => {
    down.clear();
    pressed.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = toCanvas(event);
    mouse = click;
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = toCanvas(event);
  });

  function held(code) {
    return down.has(code);
  }
  function wasPressed(code) {
    return pressed.has(code);
  }

  /** The per-frame control state for player `slot` (0 = P1, 1 = P2). */
  function controls(slot) {
    const keys = slot === 0 ? P1_KEYS : P2_KEYS;
    const axis = (held(keys.right) ? 1 : 0) - (held(keys.left) ? 1 : 0);
    return {
      axis,
      jump: wasPressed(keys.jump),
      guard: held(keys.guard),
      jab: wasPressed(keys.jab),
      kick: wasPressed(keys.kick),
      special: wasPressed(keys.special),
      sweep: wasPressed(keys.kick) && held(keys.guard),
    };
  }

  return {
    controls,
    mouse: () => mouse,
    /** The latest click, consumed on read. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    confirmPressed() {
      for (const code of CONFIRM_KEYS) if (pressed.has(code)) return true;
      return false;
    },
    pausePressed() {
      for (const code of PAUSE_KEYS) if (pressed.has(code)) return true;
      return false;
    },
    /** Drop this frame's edge-triggered presses; called once per frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
