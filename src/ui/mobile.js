import { mobileLimits } from '../storage/mobile.js';

const byId = id => document.getElementById(id);

export function playHint(o) {
  const side = o.leftHand ? '右' : '左';
  const move = {
    drag: 'なぞって移動',
    follow: '行き先をタッチ',
    stick: o.floating ? '触れた所から倒す' : side + 'スティックで移動',
    legacy: side + 'パッドかタッチで移動',
  };
  return move[o.method] + '　矢印長押しで攻撃　★でボム';
}

export function movementHint(o) {
  switch (o.method) {
    case 'drag': return '画面をなぞった分だけ移動。指を離すと停止。';
    case 'follow': return o.lift ? '指の少し上へ移動。下端では指に近づきます。' : '触れた位置へ移動。指を離すと停止。';
    case 'stick': return (o.floating ? '触れた場所から' : (o.leftHand ? '右' : '左') + 'のスティックを') +
      '行きたい方向に倒す。浅く倒すと微速。';
    default: return (o.leftHand ? '右' : '左') + 'パッドで8方向、戦場タッチで指の上へ移動。';
  }
}

export function bindMobile(settings, changed) {
  const prefs = settings.values;
  const box = byId('touch-settings');
  const controls = box.querySelectorAll('[data-mobile]');
  const warning = byId('mobile-warning');
  function warn(blocked) {
    warning.hidden = !blocked;
    if (blocked) warning.textContent = '端末に保存できないため、今回のプレイにだけ反映します。';
  }
  function sync() {
    for (const el of controls) {
      const name = el.dataset.mobile;
      if (el.type === 'checkbox') el.checked = prefs[name];
      else {
        if (mobileLimits[name]) {
          [el.min, el.max] = mobileLimits[name];
          el.nextElementSibling.value = prefs[name] + (name === 'lift' ? ' px' : '%');
        }
        el.value = prefs[name];
      }
    }
    for (const label of box.querySelectorAll('[data-for]')) {
      label.hidden = !label.dataset.for.split(' ').includes(prefs.method);
    }
    byId('move-tip').textContent = movementHint(prefs);
  }
  for (const el of controls) {
    el.addEventListener(el.type === 'range' ? 'input' : 'change', () => {
      const name = el.dataset.mobile;
      const value = el.type === 'range' ? el.valueAsNumber : el.type === 'checkbox' ? el.checked : el.value;
      if (prefs[name] === value) return;
      prefs[name] = value;
      sync();
      warn(!settings.save());
      changed(name);
    });
  }
  sync();
  warn(settings.blocked);
  return () => { warn(!settings.reset()); sync(); };
}

export function touchFeedback(touch, prefs) {
  const area = byId('move-area'), pad = byId('pad'), knob = byId('pad-knob');
  const target = byId('move-target');
  let lastX, lastY, lastCenter;
  return {
    arrange(layout) {
      const { left, top, right, bottom } = layout.movement;
      Object.assign(area.style, { left: left + 'px', top: top + 'px', width: right-left + 'px', height: bottom-top + 'px' });
      pad.classList.toggle('analog', prefs.method === 'stick');
      pad.style.setProperty('--deadzone', prefs.deadzone + '%');
      pad.hidden = prefs.method !== 'stick' && prefs.method !== 'legacy';
      pad.style.transform = knob.style.transform = '';
      knob.textContent = prefs.method === 'stick' ? '' : '✛';
      lastX = lastY = lastCenter = undefined;
    },
    draw(active, layout) {
      const stick = prefs.method === 'stick';
      const wide = stick ? prefs.floating : prefs.method !== 'legacy';
      if (area.hidden !== !(active && wide)) area.hidden = !(active && wide);
      if (!active) {
        if (!target.hidden) target.hidden = true;
        return;
      }
      const input = stick || (prefs.marker && wide) ? touch.snapshot(layout) : null;
      if (stick) {
        const center = touch.stickOrigin(), p = layout.pad;
        if (center !== lastCenter) {
          pad.hidden = prefs.floating && !center;
          pad.style.transform = center ? 'translate('+(center.x-p.x)+'px,'+(center.y-p.y)+'px)' : '';
          lastCenter = center;
        }
        const { x, y } = input.motion;
        if (x !== lastX || y !== lastY) {
          knob.style.transform = 'translate('+x*p.radius*.68+'px,'+y*p.radius*.68+'px)';
          lastX = x; lastY = y;
        }
      }
      const point = prefs.marker && !stick && wide && input.target;
      if (target.hidden !== !point) target.hidden = !point;
      if (point && (point.x !== lastX || point.y !== lastY)) {
        target.style.left = point.x / 960 * 100 + '%';
        target.style.top = point.y / 540 * 100 + '%';
        lastX = point.x; lastY = point.y;
      }
    },
  };
}
