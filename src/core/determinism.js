export function hash(text, start = 2166136261) {
  let value = start;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function xorshift(value) {
  value ^= value << 13;
  value ^= value >>> 17;
  return (value ^ (value << 5)) >>> 0;
}
