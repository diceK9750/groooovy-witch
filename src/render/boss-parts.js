// Two rows, five independent parts per row. Pivots are in part-local UVs.
// The breastplate jewel and the open throat are the unscaled combat origin.
const { sin, cos, PI } = Math;

// In later phases the bone channels heat up and the dragon's wing veins
// catch starlight. Each stroke follows a rib, in that wing's local frame.
const ribs = [
  [[.19, .42, .48, .08, .91, .026], [.24, .56, .57, .21, .96, .21], [.21, .69, .56, .32, .965, .45]],
  [[.41, .26, .57, .029, .84, .056], [.40, .283, .645, .18, .88, .29], [.39, .305, .655, .345, .865, .516]]
];

function illuminate(g, pose, type) {
  if (!pose.phase) return;
  const colors = type ? ['#82faff', '#ffb5ff'] : ['#ffe589', '#ff9b50'];
  const bright = pose.phase === 2;
  g.save();
  g.globalAlpha *= (.68 + .31 * Math.max(pose.power, pose.change)) * (1 - pose.fall);
  g.strokeStyle = colors[pose.phase - 1];
  g.lineCap = 'round';
  for (const r of ribs[type].slice(0, bright ? 3 : 2)) {
    g.beginPath(); g.moveTo(r[0], r[1]);
    g.quadraticCurveTo(r[2], r[3], r[4], r[5]);
    if (pose.glow) {
      g.save(); g.lineWidth = .025; g.globalAlpha *= .42; g.stroke(); g.restore();
    }
    g.lineWidth = .011; g.stroke();
    if (type) {
      // A constellation rides the membrane, with a brighter star at the joint.
      const x = (r[0] + 2 * r[2] + r[4]) / 4, y = (r[1] + 2 * r[3] + r[5]) / 4;
      const k = .018 + .013 * pose.change + (bright ? .009 : 0);
      g.fillStyle = '#fffaff';
      g.beginPath(); g.moveTo(x - k, y); g.lineTo(x, y - k * 1.41);
      g.lineTo(x + k, y); g.lineTo(x, y + k * 1.41); g.fill();
    }
  }
  g.restore();
}

function part(g, sheet, cell, x, y, u, v, w, h, angle, opacity = 1, wing) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  if (w < 0) g.scale(-1, 1);
  g.globalAlpha *= opacity;
  const col = cell < 8 ? cell % 4 : 4;
  const row = cell < 8 ? Math.floor(cell / 4) : cell - 8;
  g.drawImage(sheet, col * 320 + 4, row * 320 + 4, 312, 312,
    -u * Math.abs(w), -v * h, Math.abs(w), h);
  if (wing) {
    g.scale(Math.abs(w), h); g.translate(-u, -v);
    illuminate(g, wing, cell === 1 ? 0 : 1);
  }
  g.restore();
}

// The pivots meet at the combat origin even when the wings fold or the
// torso leans into a charge. Keep the breastplate upright in the screen plane.
function knight(g, sheet, pose) {
  const { t, phase, unfold, beat, tension, cast, pitch, pain, rush, fall, motion,
    bankX, bankY, change, hand, trail } = pose;
  const lift = (sin(beat) + .16 * sin(2 * beat - .6)) * motion;
  const tilt = -.078 + .038 * cos(t / 21) * motion + bankX * .092 + bankY * .065
    + tension * .128 + cast * .184 + pain * .092 - rush * .49 - fall * .13;
  const reach = 1 + phase * .043;
  const span = (178 + 21 * lift) * reach * (.47 + .53 * unfold) * (1 - .34 * rush);
  const height = (109 - 10 * lift) * (1 + .16 * tension + .045 * phase);
  const sweep = .24 + .19 * lift - tension * .21 + cast * .24 + (1 - unfold) * .77
    + fall * 1.24 + bankY * .12 - phase * .044;
  g.rotate(tilt - change * .17);
  const wind = sin(t / 19) * motion;
  const handRotation = .16 + pitch - tilt - tension * .18 + cast * .16 - fall * .7;
  const castX = -14 - 10 * cast + 4 * tension - 12 * rush;
  if (trail) {
    // Only the moving gauntlet and far wing leave an impression. A second
    // breastplate would suggest an extra contact box.
    part(g, sheet, 1, 4, -13, .07, .87, -span * .94, height, -sweep - rush * .29);
    part(g, sheet, 8, castX, -28, .75, .32, 153, 91, handRotation);
    return;
  }
  part(g, sheet, 1, 4, -13, .07, .87, -span * .94, height,
    -sweep + .1 * sin(beat - .75) * motion - rush * .29, .9, pose);
  part(g, sheet, 1, 30, -10, .07, .87, span, height * 1.03,
    sweep - .07 + rush * .88, 1, pose);
  if (hand < 1) part(g, sheet, 3, -15, -30, .68, .23, 110, 108,
    .16 + wind * .11 - tension * .42 + cast * .63 + rush * .22 - fall * 1.04, .97 * (1 - hand));
  if (hand > 0) part(g, sheet, 8, castX, -28, .75, .32, 153, 91, handRotation, hand);
  part(g, sheet, 0, 0, 0, .265, .34, 177, 151, -.034 + wind * .042 - bankX * .051);
  part(g, sheet, 2, 13 - 4 * rush, -37 + 2 * wind + 6 * fall, .31, .82, 118, 97,
    pitch * .52 + .06 * wind + pain * .15 - fall * .48 - change * .18);
  part(g, sheet, 3, 52, -30, .68, .23, 126, 123,
    -.79 - sin(t / 19 - .65) * motion * .11 - tension * .57 + cast * .42 - rush * .38
    - fall * .43 + change * .51 + phase * .064);
}

// The armoured spine follows a bent centreline. Distance between joints falls
// with local diameter, keeping the narrow tip connected throughout the stroke.
function spine(g, sheet, pose) {
  const { t, motion, phase, tension, fall, unfold } = pose;
  const curl = (.83 + .17 * unfold) * (1 + phase * .055);
  const sample = u => {
    const lag = t / 30 - u * 4.7 + pose.change * u * .82;
    const x = 63 + 136 * sin(u * PI * 1.20) - 154 * u * u * curl + motion * u * 24 * cos(lag) - u * 29 * pose.bankX;
    const y = 12 + 157 * sin(u * PI * .82) + u * (motion * 48 * sin(lag) + tension * 22 + fall * 65 - 32 * pose.bankY - 19 * pose.cast * u);
    return { x, y };
  };
  const tip = sample(1), end = sample(.93);
  part(g, sheet, 9, tip.x, tip.y, .83, .5, 119, 66, Math.atan2(end.y - tip.y, end.x - tip.x));
  let prev = sample(1.01);
  for (let i = 15; i >= 0; i--) {
    const u = 1 - (1 - i / 15) ** 1.39;
    const p = sample(u);
    const size = 38 + 128 * (1 - u ** 1.32);
    const angle = Math.atan2(prev.y - p.y, prev.x - p.x);
    part(g, sheet, 6, p.x, p.y, .48, .58, size, size, angle - 1.12, .98);
    prev = p;
  }
}

// Pivot the lower mandible against the cheek. Clip only the actual jaw and
// teeth; leave the throat, horn roots and muzzle on the upper skull.
function head(g, sheet, angle, bite) {
  g.save();
  g.rotate(angle);
  g.scale(252 / 627, 212 / 627);
  g.translate(-155, -389);
  const jaw = new Path2D();
  jaw.moveTo(0, 388);
  jaw.lineTo(108, 383);
  jaw.lineTo(166, 352);
  jaw.lineTo(205, 346);
  jaw.lineTo(226, 390);
  jaw.lineTo(187, 437);
  jaw.lineTo(145, 479);
  jaw.lineTo(133, 627);
  jaw.lineTo(0, 627);
  jaw.closePath();
  const upper = new Path2D();
  upper.rect(0, 0, 627, 627);
  upper.addPath(jaw);
  g.save();
  g.clip(upper, 'evenodd');
  g.drawImage(sheet, 4, 324, 312, 312, 0, 0, 627, 627);
  g.restore();
  g.translate(193, 401);
  g.rotate(bite);
  g.translate(-193, -401);
  g.clip(jaw);
  g.drawImage(sheet, 4, 324, 312, 312, 0, 0, 627, 627);
  g.restore();
}

// Grow a short articulated neck between the moving chest and the locked
// breath source. Longer bends use more overlapping scale plates.
function neck(g, sheet, pose) {
  const { jawX: x, jawY: y } = pose;
  const length = Math.hypot(x, y);
  if (length < 2) return;
  const bend = Math.min(83, length * .61);
  const steps = Math.ceil(length / 28) + 2;
  const size = Math.min(1, length / 40);
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const a = Math.atan2(y, x - 58 + bend * (1 - 2 * u));
    const scale = 116 - 35 * u;
    part(g, sheet, 6, 58 + (x - 58) * u + bend * u * (1 - u), y * u + 8,
      .48, .56, scale, scale, a - 1.12, size);
  }
}

function dragon(g, sheet, pose) {
  const { t, phase, unfold, beat, motion, tension, cast, pitch, pain, fall,
    bankX, bankY, change, jawX, jawY, lock } = pose;
  const lift = motion * (sin(beat) + .15 * sin(beat * 2 - .65));
  const wind = motion * sin(t / 22);
  const sweep = .19 * lift - .16 * tension + .23 * cast + .70 * fall + .14 * bankY;
  const w = (282 + phase * 16 + lift * 26) * (.48 + .52 * unfold);
  const h = 230 - 35 * lift + 19 * tension + 5 * phase;
  const rake = .1 * bankX - .058 * phase + .18 * change;
  part(g, sheet, 5, 68, 12, .07, .87, -w * .92, h,
    -.19 - sweep - rake + .065 * sin(beat - .86) * motion, .87, pose);
  part(g, sheet, 7, 59, 36, .83, .12, 154, 150,
    .46 + .12 * wind - tension * .46 + cast * .42 + .21 * bankX, .93);
  spine(g, sheet, pose);
  part(g, sheet, 5, 125, 26, .08, .86, w * 1.09, h * 1.08, .18 + sweep + rake, 1, pose);
  part(g, sheet, 7, 147, 36, .83, .12, 153, 155,
    -.16 - .13 * wind - tension * .45 + cast * .49 - fall * .77 - .22 * bankY);
  neck(g, sheet, pose);
  const bite = (.28 + .095 * wind) * (1 - Math.max(tension, cast, fall, lock)) * motion;
  const nod = pitch - .025 - .055 * wind + pain * .11 + cast * .155 + bankY * .12 - change * .29;
  g.translate(jawX, jawY);
  head(g, sheet, nod * (1 - lock) - fall * .59, bite);
}

export function drawBossParts(g, sheet, pose) {
  g.save();
  g.translate(pose.x, pose.y);
  if (pose.right) g.scale(-1, 1);
  g.imageSmoothingEnabled = true;
  if (pose.kind === 'B01') knight(g, sheet, pose);
  else dragon(g, sheet, pose);
  g.restore();
}
