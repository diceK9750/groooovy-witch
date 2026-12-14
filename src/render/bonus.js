// SCORE belongs to the ledger. Badges retain the exact award entries only.
import { playerFrame,enemyFrame,referencePresentation } from '../../data/presentation.js';
const styles = {
  noMiss:   ['NO MISS',   '#ffe181','M-12 -6 L-5 -4 L0 3 L5 -4 L12 -6 L9 1 L4 3 L0 9 L-4 3 L-9 1 Z'],
  noDamage: ['NO DAMAGE', '#8ef4ff','M0 -10 L9 -6 L8 3 L0 11 L-8 3 L-9 -6 Z M0 -6 L0 6 L5 1 L6 -4 Z'],
  rank:     ['RANK UP',   '#ffab77','M-11 -6 L-5 -1 L0 -10 L5 -1 L11 -6 L8 5 L-8 5 Z M-8 7 H8 V9 H-8 Z'],
  quick:    ['HIGH SPEED','#ff9ce1','M2 -10 L-7 2 H-1 L-4 11 L8 -3 H2 L6 -10 Z M-12 -4 H-5 L-7 -1 H-12 Z'],
  eneMax:   ['ENE MAX',   '#87ffca','M0 -11 L9 -2 L0 11 L-9 -2 Z M0 -6 L-5 -2 L0 5 L5 -2 Z'],
};

// A short, local title with a deep ink edge stays legible over both skies.
function lettering(g,text,x,y,size,width,color) {
  g.font = 'italic 900 '+size+'px "Arial Black", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.strokeStyle = '#160f35';
  g.lineWidth = Math.max(4,size*.16);
  g.strokeText(text,x,y+2,width);
  g.strokeText(text,x,y,width);
  g.fillStyle = color;
  g.fillText(text,x,y,width);
}

export function drawStageCue(g,view,reduced) {
  if (!referencePresentation(view) || view.tutorial) return;
  const {phase,stage,phaseTick:age} = view.stage;
  const ready = phase === 'road' && stage === 1;
  const duration = ready ? 144 : 54;
  if ((!ready && phase !== 'boss') || age <= 0 || age >= duration) return;
  g.save();
  const enter = reduced ? 0 : (1-Math.min(1,age/20))**2;
  g.globalAlpha = Math.min(1,age/7,(duration-age)/12);
  g.translate(480, (ready ? 202 : 117) + 16*enter);
  const color = ready ? '#8df6ff' : '#ffb78a';
  const edge = ready ? 124 : 90;
  for (const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    g.translate(edge+26*enter,0);
    g.fillStyle=color;
    g.beginPath();
    g.moveTo(-7,0);g.lineTo(0,-10);g.lineTo(6,-2);
    g.lineTo(64,0);g.lineTo(6,2);g.lineTo(0,10);g.closePath();g.fill();
    g.restore();
  }
  lettering(g,ready?'READY':'BOSS',0,0,ready?54:37,edge*2-20,'#fff8e4');
  g.restore();
}

function awardTitle(g,b,x,y,tick,reduced) {
  const [name,color,path] = styles[b.kind];
  const age=tick-b.tick;
  const enter=reduced?0:(1-Math.min(1,age/20))**2;
  g.save();
  g.globalAlpha=Math.min(1,(84-age)/12);
  g.translate(x,y);
  lettering(g,name,-14-22*enter,-11,26,160,color);
  lettering(g,'BONUS',-23+14*enter,13,17,75,'#fff8ea');
  lettering(g,'+'+b.points,57+24*enter,12,23,79,color);
  g.translate(-79,12);
  g.fillStyle='#201336';
  const crest=new Path2D(path);
  g.lineWidth=4;g.strokeStyle='#201336';g.stroke(crest);
  g.fillStyle=color;g.fill(crest,'evenodd');
  g.restore();
}

function badge(g,b,x,y,tick,reduced) {
  const [name,color,path] = styles[b.kind];
  const age = tick-b.tick;
  const bounce = reduced ? 0 : (1-Math.min(1,age/22))**2;
  g.save();
  g.translate(x,y);
  g.globalAlpha = Math.min(1,(84-age)/12);
  // A folded pennant with a different crest and motion for every spell.
  g.translate(b.kind==='quick'?16*bounce:0,b.kind==='rank'?8*bounce:0);
  g.beginPath();
  g.moveTo(-104,0); g.lineTo(-91,-16); g.lineTo(101,-16);
  g.lineTo(92,0); g.lineTo(101,16); g.lineTo(-91,16); g.closePath();
  g.fillStyle = '#1e1138ed'; g.fill();
  g.lineWidth = 1.6; g.strokeStyle = color; g.stroke();
  g.fillStyle = color;
  g.fillRect(-86,12,174*(1-age/84),2);
  g.save();
  g.translate(-81,0);
  if (b.kind==='eneMax') g.rotate(Math.PI*2*bounce);
  const size = 1+(b.kind==='noDamage' ? .8 : .35)*bounce;
  g.scale(size,size);
  g.fill(new Path2D(path),'evenodd');
  g.restore();
  g.textBaseline = 'middle';
  g.font = '900 16px Arial,sans-serif';
  g.textAlign = 'left';
  g.fillStyle = '#fffbee';
  g.fillText(name,-65,0,102);
  g.textAlign = 'right';
  g.font = 'bold 18px monospace';
  g.fillStyle = color;
  g.fillText('+'+b.points,86,0,47);
  if (!reduced) {
    const span = b.kind==='noMiss'?46:23;
    for (const side of [-1,1]) {
      const dx = side*(102+span*(1-bounce)), dy = 5*Math.sin(age*.14);
      const r = 2+5*bounce;
      g.fillRect(dx-r,dy-1,2*r,2); g.fillRect(dx-1,dy-r,2,2*r);
    }
  }
  g.restore();
}

// Choose a clear space. A wall or the player can displace an award,
// but individual bullets must never drag it across the playfield.
const slots = [92,136,472,428].flatMap(y=>[480,232,728].map(x=>({x,y})));
const titleSlots = [96,160,467,403].flatMap(y=>[480,232,728].map(x=>({x,y})));
function place(view,b,used) {
  const obstacles = view.enemies.filter(e=>e.indestructible || e.boss);
  const enhanced=referencePresentation(view);
  const positions=enhanced?titleSlots:slots;
  function weight(p) {
    if (used.includes(p)) return Infinity;
    const near = (actor,w,h)=>Math.abs(p.x-actor.x)<107+w && Math.abs(p.y-actor.y)<(enhanced?31:19)+h;
    let cost = p===b.slot ? -20 : 0;
    if (near(view.position,enhanced?playerFrame[0]/2+5:41,enhanced?playerFrame[1]*.75:49)) cost += 200;
    for (const body of obstacles) {
      if (near(body,body.width/2+12,body.height/2)) cost += 120;
    }
    if (p.y>400) cost += 8;
    if (view.enemies.some(a=>{const r=enhanced?enemyFrame(a,true)?.[0]/2||a.radius:a.radius;return !a.indestructible&&near(a,r,r)})) cost += 6;
    if (view.hostile.some(a=>near(a,a.radius,a.radius))) cost += 3;
    return cost;
  }
  let best=positions[0], min=Infinity;
  for (const p of positions) {
    const value=weight(p);
    if (value<min) { best=p; min=value; }
  }
  b.slot=best;
  used.push(best);
  return best;
}

export function createBadges() {
  let active = [];
  return {
    reset() { active = []; },
    observe(e) {
      active = active.filter(b=>e.tick-b.tick<84);
      if (e.type!=='bonus' || !Object.hasOwn(styles,e.kind)) return;
      // Several thresholds can fire together. Each event contributes once.
      const current = active.find(b=>b.kind===e.kind);
      if (current) {
        current.points += e.points;
        current.tick = e.tick;
      } else active.push({kind:e.kind,points:e.points,tick:e.tick});
    },
    draw(g,view,reduced) {
      active = active.filter(b=>view.tick-b.tick<84);
      const used = [];
      for (const entry of active) {
        const {x,y} = place(view,entry,used);
        if (referencePresentation(view)) awardTitle(g,entry,x,y,view.tick,reduced);
        else badge(g,entry,x,y,view.tick,reduced);
      }
    },
  };
}
