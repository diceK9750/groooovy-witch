// Original artwork drawn procedurally; no pixels or assets copied from the PS game.
// Candidate only. The F2 visible envelope shares its simulation band dimensions.
export function drawFrontShot(ctx,shot) {
  if (!['front-bolt','front-crescent'].includes(shot.frontShape)) return false;
  ctx.save();
  ctx.translate(shot.x,shot.y);
  if (shot.frontShape === 'front-bolt') {
    // Bright small horizontal firebolt; tail is a purely decorative glow.
    ctx.fillStyle='#f2a13f';
    ctx.beginPath();
    ctx.moveTo(-21,0); ctx.quadraticCurveTo(-8,-9,4,-8);
    ctx.quadraticCurveTo(18,-7,20,0); ctx.quadraticCurveTo(18,7,4,8);
    ctx.quadraticCurveTo(-8,9,-21,0); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff1ad';
    ctx.beginPath(); ctx.ellipse(7,0,10,5,0,0,Math.PI*2); ctx.fill();
  } else {
    const w=shot.band[0]/2,h=shot.band[1]/2;
    ctx.scale(w/22,h/20);
    ctx.fillStyle='#eeb52c';
    ctx.beginPath();
    ctx.moveTo(-22,-20);
    ctx.quadraticCurveTo(15,-18,22,0);
    ctx.quadraticCurveTo(15,18,-22,20);
    ctx.quadraticCurveTo(2,0,-22,-20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#fff2a5';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#fff2b3';
    ctx.beginPath();
    ctx.moveTo(1,-13);ctx.quadraticCurveTo(18,-9,20,0);
    ctx.quadraticCurveTo(18,9,1,13);
    ctx.quadraticCurveTo(12,0,1,-13);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
  return true;
}

export function drawFrontBeam(ctx,effect) {
  if (effect.frontShape !== 'front-ray') return false;
  ctx.save();
  ctx.lineCap='round';
  for (const [fraction,color] of [[1,'#9b354d'],[.78,'#ea5d50'],[.44,'#ffae79'],[.18,'#fff0cf']]) {
    ctx.lineWidth=effect.width*fraction;ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(effect.x,effect.y);ctx.lineTo(effect.endX,effect.y);ctx.stroke();
  }
  ctx.restore();
  return true;
}
