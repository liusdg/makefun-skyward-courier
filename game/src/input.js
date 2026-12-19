// Keyboard and mouse steering. Held inputs become smooth bank and pitch commands;
// one-shot keys are queued so a press between frames is never lost.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CLIMB = new Set(['ArrowUp', 'KeyW']);
const DIVE = new Set(['ArrowDown', 'KeyS']);
const THROTTLE_UP = new Set(['ShiftLeft', 'ShiftRight', 'KeyE']);
const THROTTLE_DOWN = new Set(['ControlLeft', 'ControlRight', 'KeyQ']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const held = new Set();
  let pointerBank = 0;
  let pointerPitch = 0;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    held.add(event.code);
    if (CONFIRM.has(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    else if (LEFT.has(event.code) || RIGHT.has(event.code) || CLIMB.has(event.code) ||
             DIVE.has(event.code) || THROTTLE_UP.has(event.code) || THROTTLE_DOWN.has(event.code)) {
      // Steering keys are handled by control() below.
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    pointerBank = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerPitch = ((event.clientY - rect.top) / rect.height - 0.5) * -2;
  });
  target.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  function axis(negative, positive) {
    let value = 0;
    for (const code of negative) if (held.has(code)) value -= 1;
    for (const code of positive) if (held.has(code)) value += 1;
    return Math.max(-1, Math.min(1, value));
  }

  return {
    control() {
      const keyboardBank = axis(LEFT, RIGHT);
      const keyboardPitch = axis(DIVE, CLIMB);
      return {
        bank: Math.abs(keyboardBank) > 0 ? keyboardBank : pointerBank,
        pitch: Math.abs(keyboardPitch) > 0 ? keyboardPitch : pointerPitch,
        throttle: axis(THROTTLE_DOWN, THROTTLE_UP),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
