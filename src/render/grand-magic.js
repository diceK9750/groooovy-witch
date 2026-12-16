// The Orrery. All motion follows combat time, including pause and slow frames.
// The field is painted behind shots, actors, boundaries and warning markers.
const tau = 2*Math.PI;
const clamp = t => Math.max(0, Math.min(1,t));
const ease = t => 1-(1-clamp(t))**3;
const gold = '#ffd477', pearl = '#fff8d6', ice = '#93faff', rose = '#ff91db';

function star(g,x,y,r,color,ratio=1) {
  g.save();
  g.translate(x,y);
  g.scale(1,ratio);
  g.beginPath();
  for (let i=0; i<8; i++) {
    const a = i*tau/8, d = i%2 ? r*.24 : r;
    g.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.fillStyle = pearl;
  g.fillRect(-r*.12,-r*.12,r*.24,r*.24);
  g.restore();
}

function ring(g,r,width,color,from=0,to=tau) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.beginPath();
  g.arc(0,0,r,from,to);
  g.stroke();
}

function seal(g,r,angle,simple) {
  g.save();
  g.rotate(angle);
  ring(g,r+4,1,pearl);
  ring(g,r,3,gold);
  ring(g,r*.84,1.5,ice);
  ring(g,r*.52,1.5,rose);
  g.setLineDash([2,Math.max(2,tau*r*.93/72-2)]);
  ring(g,r*.93,5,pearl);
  g.setLineDash([]);
  if (!simple) {
    g.strokeStyle = gold;
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i=0;i<=8;i++) {
      const a = i*tau*3/8;
      g.lineTo(Math.cos(a)*r*.84,Math.sin(a)*r*.84);
    }
    g.stroke();
    for (let i=0;i<8;i++) {
      g.rotate(tau/8);
      ring(g,r*.73,3,i%2?ice:rose,-.21,.21);
      g.beginPath();
      g.moveTo(r*.58,0);
      g.lineTo(r*.84,-r*.07);
      g.lineTo(r*1.12,0);
      g.lineTo(r*.84,r*.07);
      g.closePath();
      g.fillStyle = '#39255e';
      g.fill();
      g.strokeStyle = pearl;
      g.lineWidth = 1.4;
      g.stroke();
      star(g,r*.86,0,Math.min(10,r*.08),i%2?ice:gold,.62);
    }
  }
  g.restore();
}

// Long, tapering meteors orbit on intersecting ellipses. Each half-second
// impact sends a new pair across the field, followed by a decaying wake.
function meteor(g,angle,tilt,rx,ry,color,power) {
  g.save();
  g.rotate(tilt);
  const point = a => [Math.cos(a)*rx,Math.sin(a)*ry];
  const [x0,y0] = point(angle);
  for (const [width,ink,opacity] of [[19,color,.21],[9,color,.9],[3,pearl,1]]) {
    const wash = g.createRadialGradient(x0,y0,0,x0,y0,rx*.95);
    wash.addColorStop(0,ink);
    wash.addColorStop(1,ink+'00');
    g.fillStyle = wash;
    g.globalAlpha = power*opacity;
    g.beginPath();
    for (const side of [1,-1]) {
      for (let i=0;i<=36;i++) {
        const u = (side===1 ? i : 36-i)/36;
        const a = angle-u*1.6;
        const dx = ry*Math.cos(a), dy = rx*Math.sin(a);
        const offset = side*width*(1-u)/Math.hypot(dx,dy);
        g.lineTo(rx*Math.cos(a)+dx*offset,ry*Math.sin(a)+dy*offset);
      }
    }
    g.closePath();
    g.fill();
  }
  g.globalAlpha = power;
  const [x,y] = point(angle);
  star(g,x,y,28,color,1.55);
  star(g,x,y,16,pearl,1.55);
  g.restore();
}

export function drawGrandMagic(g,view,budget,reduced,glow) {
  const {bombStart,bombUntil} = view.combat;
  const t = view.tick-bombStart;
  if (bombStart == null || t < 0 || view.tick >= bombUntil) return 0;
  const {x,y} = view.position;
  const fade = clamp((bombUntil-view.tick)/26);
  const beat = (t%30)/30;
  const wave = 1-ease(beat);
  const spread = ease((t-6)/53);
  const power = fade*(glow ? 1 : .72);
  g.save();
  if (reduced) {
    g.translate(x,y);
    g.globalAlpha = power*.73;
    seal(g,57,0,true);
    g.restore();
    return 0;
  }
  g.globalAlpha = power*(.19+.27*spread);
  g.fillStyle = '#100637';
  g.fillRect(0,56,960,484);
  const cx = x+(480-x)*spread, cy = y+(298-y)*spread;
  g.translate(cx,cy);
  const radius = 36+49*ease(t/11)+111*spread+9*wave;
  if (glow) {
    const aura = g.createRadialGradient(0,0,0,0,0,radius*1.7);
    aura.addColorStop(0,'#faa0ff16');
    aura.addColorStop(.39,'#823dce38');
    aura.addColorStop(.57,'#ff68b853');
    aura.addColorStop(.64,'#785fff33');
    aura.addColorStop(1,'#4990ff00');
    g.globalAlpha = power;
    g.fillStyle = aura;
    g.fillRect(-960,-540,1920,1080);
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.globalAlpha = power*(.79-.39*spread+.12*wave);
  seal(g,radius,t*.011,false);
  g.globalAlpha = power*.7;
  for (let j=0;j<4;j++) {
    const a = j*tau/4-t*.019;
    ring(g,radius*1.22,2,j%2?ice:gold,a,a+1.26);
    ring(g,radius*1.26,1,pearl,a+.28,a+1.05);
    star(g,Math.cos(a)*radius*1.22,Math.sin(a)*radius*1.22,8,pearl);
  }
  // The pulse front is a moving rim, never an opaque full-field flash.
  const shock = 38+576*(1-(1-beat)**2);
  g.globalAlpha = power*(1-beat)*.25;
  ring(g,shock,22*(1-beat)+1,ice);
  g.globalAlpha = power*(1-beat)*.83;
  ring(g,shock,2.5,pearl);
  ring(g,shock*.94,1,gold);
  for (let i=0;i<8;i++) {
    const a=i*tau/8+t*.009;
    ring(g,shock*.97,3,i%2 ? ice : rose,a,a+.42);
  }
  const orbit = 58+434*spread;
  for (let j=0;j<4;j++) {
    const left = j%2;
    meteor(g,t*.059+(j>>1)*Math.PI+left*1.9,left ? .37 : -.37,orbit,orbit*.31,
      [gold,ice,rose,gold][j],power*(.65+.28*wave)*ease(t/12));
  }
  g.restore();

  g.save();
  g.translate(x,y);
  g.globalAlpha = fade*.9;
  ring(g,39+6*wave,2,pearl);
  ring(g,43+6*wave,1,ice);
  const count = Math.min(84,budget);
  for (let i=0;i<count;i++) {
    const a = i*2.399963+t*.006;
    const life = ((t+i*19)%62)/62;
    const distance = (50+630*life)*(.18+.82*spread);
    const px = Math.cos(a)*distance+spread*(480-x);
    const py = Math.sin(a)*distance*.58+spread*(298-y)+Math.max(0,t-120)**2*.12;
    g.globalAlpha = power*Math.sin(Math.PI*life);
    star(g,px,py,2+(i%7)*1.15,[pearl,gold,ice,rose][i%4],1.4);
  }
  g.restore();
  return count;
}
