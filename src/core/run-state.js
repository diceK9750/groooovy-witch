export function createRunState(onClear) {
  const reasons = new Set();
  let phase = 'title';
  return {
    get phase() { return phase; },
    get reasons() { return [...reasons]; },
    setReason(reason, active) {
      if (!active) {
        reasons.delete(reason);
        return;
      }
      if (reasons.has(reason)) return;
      reasons.add(reason);
      if (phase === 'running') phase = 'paused';
      onClear();
    },
    start() {
      reasons.delete('manual');
      reasons.delete('stall');
      reasons.delete('fullscreen');
      phase = reasons.size ? 'paused' : 'running';
      onClear();
    },
    resume() {
      if (phase !== 'paused') return;
      for (const reason of reasons) {
        if (!['manual', 'stall', 'fullscreen'].includes(reason)) return;
      }
      reasons.clear();
      onClear();
      phase = 'running';
    },
    end() {
      phase = 'result';
      onClear();
    },
    title() {
      phase = 'title';
      reasons.delete('manual');
      reasons.delete('stall');
      reasons.delete('fullscreen');
      onClear();
    },
  };
}
