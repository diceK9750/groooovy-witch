import { engine } from '../../data/engine.js';
import { unit, zero } from '../game/player.js';

const directions = [
  ['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight'], ['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown'],
];
const attacks = [['KeyJ', 'KeyZ'], ['KeyK', 'KeyX'], ['KeyL', 'KeyC']];
const bombs = ['Space', 'KeyV'];
export const controlKeys = new Set([...directions.flat(), ...attacks.flat(), ...bombs, 'Escape']);
const vector = ([left, right, up, down]) => unit(Number(right) - left, Number(down) - up);
const valid = v => v.x !== 0 || v.y !== 0;
const attackBits = ([rear, vertical, front]) => (rear ? 4 : 0) | (vertical ? 2 : 0) | (front ? 1 : 0);

export function analog(x, y) {
  const length = Math.hypot(x, y);
  const { deadzone } = engine.stick;
  if (!(length > deadzone)) return zero;
  const scale = (Math.min(1, length) - deadzone) / ((1 - deadzone) * length);
  return { x: x * scale, y: y * scale };
}

export function createKeyboard() {
  const keys = new Set();
  return {
    down(code, repeat) {
      if (repeat || keys.has(code)) return null;
      keys.add(code);
      if (bombs.includes(code)) return 'bomb';
      if (code === 'Escape') return 'pause';
      return null;
    },
    up: code => keys.delete(code),
    clear: () => keys.clear(),
    snapshot() {
      const any = group => group.some(code => keys.has(code));
      return { motion: vector(directions.map(any)), attack: attackBits(attacks.map(any)) };
    },
  };
}

export function createGamepad() {
  let active = null;
  let disconnected = false;
  let previous = [];
  const neutral = new Set();
  return {
    clear() { neutral.clear(); },
    release() {
      active = null;
      disconnected = false;
      neutral.clear();
      previous = [];
    },
    poll(pads) {
      const connected = Array.from(pads).filter(pad => pad && pad.connected !== false);
      const standard = connected.filter(pad => pad.mapping === 'standard');
      const engaged = pad => pad.buttons.some(button => button.pressed) ||
        valid(analog(pad.axes[0] || 0, pad.axes[1] || 0));
      for (const index of neutral) {
        if (!standard.some(pad => pad.index === index)) neutral.delete(index);
      }
      for (const candidate of standard) {
        if (!engaged(candidate)) neutral.add(candidate.index);
      }
      if (active !== null && !standard.some(pad => pad.index === active)) disconnected = true;
      const pad = active === null
        ? standard.find(engaged)
        : standard.find(candidate => candidate.index === active);
      const warning = connected.some(candidate => candidate.mapping !== 'standard');
      const idle = { motion: zero, dpad: zero, attack: 0, edges: [], warning, disconnected };
      if (!pad) return idle;

      if (active === null) {
        active = pad.index;
        // After a clear, the newly selected controller must also go neutral.
        previous = [];
      }
      const pressed = pad.buttons.map(button => button.pressed);
      if (!neutral.has(pad.index) || disconnected) {
        if (!engaged(pad)) {
          disconnected = false;
        }
        previous = pressed;
        return { ...idle, disconnected };
      }
      const edges = [0, 1, 2, 9, 12, 13, 14, 15].filter(index => pressed[index] && !previous[index]);
      previous = pressed;
      return {
        motion: analog(pad.axes[0] || 0, pad.axes[1] || 0),
        dpad: vector([14, 15, 12, 13].map(index => Boolean(pressed[index]))),
        attack: attackBits([pressed[0], pressed[3], pressed[1]]),
        edges, warning, disconnected,
      };
    },
  };
}

export function resolveInput(keyboard, pad, touch, mode, bomb) {
  if (mode === 'touch') return { ...touch, bomb };
  const motion = valid(keyboard.motion) ? keyboard.motion : valid(pad.dpad) ? pad.dpad : pad.motion;
  return { motion, attack: keyboard.attack | pad.attack, bomb };
}
