export function hash(text, start = 2166136261) {
  let value = start;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

// Used only for the stage replay hash. Rendering, collisions and scoring still
// receive the full-precision simulation state.
export function stageHashJson(state) {
  return JSON.stringify(state, (_key, value) => Number.isFinite(value) && !Number.isInteger(value)
    ? Math.round(value * 1e6) / 1e6 : value);
}

export function xorshift(value) {
  value ^= value << 13;
  value ^= value >>> 17;
  return (value ^ (value << 5)) >>> 0;
}
