// Original procedural defeat effect: local white flash, expanding segmented
// ring and soft residual light. Does not read or mutate simulation randomness.
export const defeatTicks=26;
const tau=Math.PI*2;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function defeatRadius(frameSize) {
  return clamp(Math.round(frameSize*.37),16,53);
}
export function drawDefeatBurst(ctx, effect, tick, reduced=false, glow=true) {
  const elapsed=tick-effect.born;
  if (!Number.isFinite(elapsed)||elapsed<0||elapsed>=defeatTicks) return 0;
  const t=elapsed/defeatTicks, r=effect.radius;
  if (!Number.isFinite(r)||r<=0) return 0;
  const x=effect.x,y=effect.y,opacity=1-t;
  ctx.save();
  ctx.globalAlpha=opacity;
  // Compact flash only, with no full-screen strobe or shake.
  if (elapsed<7) {
    const u=elapsed/7;
    ctx.fillStyle=glow&&!reduced?'#fff9db':'#f2ead5';
    ctx.beginPath();
    ctx.arc(x,y,r*(.44+.28*u),0,tau);
    ctx.fill();
    if (glow&&!reduced) {
      ctx.globalAlpha=opacity*.38;
      ctx.fillStyle='#fff';
      ctx.beginPath();ctx.arc(x,y,r*(.75+.14*u),0,tau);ctx.fill();
    }
  }
  ctx.globalAlpha=opacity*(reduced?.63:.92);
  ctx.strokeStyle='#fffefa';
  ctx.lineWidth=Math.max(1,(reduced?2:3)*(1-t));
  const rr=r*(.43+.86*(1-(1-t)**2));
  if (reduced) {
    ctx.beginPath();ctx.arc(x,y,rr,0,tau);ctx.stroke();
  } else {
    // Four separate arcs resemble the white segmented rings in the reference.
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+effect.seed*.013+.74*t;
      ctx.beginPath();ctx.arc(x,y,rr,a+.13,a+1.28);ctx.stroke();
    }
    ctx.globalAlpha=opacity*.72;
    ctx.fillStyle='#fefbdc';
    for(let i=0;i<4;i++){
      const a=effect.seed*.17+i*Math.PI/2;
      const d=r*(.29+.78*t);
      const q=Math.max(1,Math.round(4*opacity));
      ctx.save();ctx.translate(x+Math.cos(a)*d,y+Math.sin(a)*d);ctx.rotate(a);
      ctx.fillStyle=i%2?'#ffe491':'#fcffff';
      ctx.beginPath();ctx.moveTo(-q*2,0);ctx.lineTo(q,-q*.58);
      ctx.lineTo(q*2.4,0);ctx.lineTo(q,q*.58);ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
  // Preserve the global visual budget. This is a logical cluster count.
  return reduced?3:9;
}
