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
  let ambiguous = false;
  let selected = false;
  let keyboardOnly = false;
  let available = [];
  let previous = [];
  const neutral = new Map();
  const sameSlot = (pad, owner) => pad.index === owner.index && pad.id === owner.id;
  const matching = (pads, owner) => pads.filter(pad => owner.id && pad.id === owner.id);

  function own(pad) {
    active = { index: pad.index, id: pad.id };
    ambiguous = matching(available, active).length > 1;
    previous = [];
  }

  function release() {
    active = null;
    disconnected = false;
    ambiguous = false;
    selected = false;
    keyboardOnly = false;
    neutral.clear();
    previous = [];
  }

  return {
    clear() { neutral.clear(); },
    release,
    useKeyboard() {
      release();
      keyboardOnly = true;
    },
    select(index) {
      const pad = available.find(candidate => candidate.index === index);
      if (!disconnected || !pad) return;
      own(pad);
      selected = true;
      neutral.clear();
    },
    poll(pads) {
      const connected = Array.from(pads).filter(pad => pad && pad.connected !== false);
      available = connected.filter(pad => pad.mapping === 'standard');
      const warning = connected.some(candidate => candidate.mapping !== 'standard');
      const idle = { motion: zero, dpad: zero, attack: 0, edges: [], warning, disconnected, choices: [] };
      if (keyboardOnly) return idle;

      const engaged = pad => pad.buttons.some(button => button.pressed) ||
        valid(analog(pad.axes[0] || 0, pad.axes[1] || 0));
      for (const [index, id] of neutral) {
        if (!available.some(pad => pad.index === index && pad.id === id)) neutral.delete(index);
      }
      for (const candidate of available) {
        if (!engaged(candidate)) neutral.set(candidate.index, candidate.id);
      }

      const current = active && available.find(pad => sameSlot(pad, active));
      if (active) {
        const matches = matching(available, active);
        // A same-model peer seen during ownership may still be connected after
        // the actual owner leaves; require an explicit choice in that case.
        ambiguous ||= matches.length > 1;
        disconnected ||= !current;
        if (disconnected) {
          if (!current) selected = false;
          const candidate = selected ? current : !ambiguous && matches.length === 1 ? matches[0] : null;
          if (candidate && !engaged(candidate)) {
            own(candidate);
            selected = false;
            disconnected = false;
            return { ...idle, disconnected: false };
          }
          return { ...idle, disconnected: true, choices: available.map(pad => pad.index) };
        }
      }

      let pad = current;
      if (!active) {
        const candidates = available.filter(engaged);
        if (candidates.length !== 1) return idle;
        [pad] = candidates;
        own(pad);
      }
      const pressed = pad.buttons.map(button => button.pressed);
      if (!neutral.has(pad.index)) return idle;
      const edges = [0, 1, 2, 9, 12, 13, 14, 15].filter(index => pressed[index] && !previous[index]);
      previous = pressed;
      return {
        motion: analog(pad.axes[0] || 0, pad.axes[1] || 0),
        dpad: vector([14, 15, 12, 13].map(index => Boolean(pressed[index]))),
        attack: attackBits([pressed[0], pressed[3], pressed[1]]),
        edges, warning, disconnected, choices: [],
      };
    },
  };
}

export function resolveInput(keyboard, pad, touch, mode, bomb) {
  if (mode === 'touch') return { ...touch, bomb };
  const motion = valid(keyboard.motion) ? keyboard.motion : valid(pad.dpad) ? pad.dpad : pad.motion;
  return { motion, attack: keyboard.attack | pad.attack, bomb };
}
