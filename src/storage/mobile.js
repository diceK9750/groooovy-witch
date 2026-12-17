// Keep mobile preferences independent of the existing settings and score boards.
export const mobileKey = 'groooovy-witch:mobile-controls:v1';
export const methods = ['drag', 'stick', 'follow', 'legacy'];
export const mobileLimits = {
  sensitivity: [50, 200], stickSize: [75, 150], deadzone: [5, 35], lift: [0, 96],
  size: [75, 150], opacity: [30, 100],
};

function defaults({ size, opacity }) {
  return { schemaVersion: 1, method: 'drag', sensitivity: 100, floating: false,
    deadzone: 15, stickSize: 100, lift: 48, marker: true, leftHand: false, size, opacity };
}

function valid(v) {
  return v?.schemaVersion === 1 && methods.includes(v.method) &&
    ['floating', 'marker', 'leftHand'].every(key => typeof v[key] === 'boolean') &&
    Object.entries(mobileLimits).every(([key, [min, max]]) =>
      Number.isInteger(v[key]) && v[key] >= min && v[key] <= max);
}

export function mobileSettings(legacy, storage = () => window.localStorage) {
  const values = defaults(legacy);
  let blocked = false;
  try {
    const saved = storage().getItem(mobileKey);
    if (saved !== null) {
      const data = JSON.parse(saved);
      if (!valid(data)) blocked = true;
      else for (const key of Object.keys(values)) values[key] = data[key];
    }
  } catch { blocked = true; }

  function save() {
    if (blocked || !valid(values)) return false;
    try {
      const current = storage().getItem(mobileKey);
      if (current !== null && !valid(JSON.parse(current))) return false;
      storage().setItem(mobileKey, JSON.stringify(values));
      return true;
    } catch { return false; }
  }
  return { values, blocked, save,
    reset() {
      Object.assign(values, defaults({ size: 100, opacity: 65 }));
      return save();
    },
  };
}
