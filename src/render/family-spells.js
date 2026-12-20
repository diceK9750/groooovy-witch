// New procedural effects based on user observations. No original assets copied.
import { drawAurora, drawFork, drawWell, drawLight, drawLance, drawVeil, drawWave } from './aurora.js';

const tau=2*Math.PI;
function disk(ctx,x,y,r,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function starLance(ctx,shot,faceted=false) {
  const p=1-Math.max(0,Math.min(1,shot.starRemaining/shot.starDistance));
  const star=[[-1,0],[-.25,-.25],[0,-1],[.25,-.25],[1,0],[.25,.25],[0,1],[-.25,.25]];
  const lance=faceted
    ? [[-.61,0],[.24,-.59],[1.45,-.26],[2.72,-.39],[2.25,0],[2.72,.39],[1.45,.26],[.24,.59]]
    : [[-2.6,0],[-.8,-.24],[.4,-.42],[1.2,-.27],[1.5,0],[1.2,.27],[.4,.42],[-.8,.24]];
  for (const [scale,color] of [[1,'#273b95'],[.87,'#38c8ff'],[.60,'#f1fdff']]) {
    ctx.fillStyle=color;ctx.beginPath();
    for (let i=0;i<8;i++) {
      const x=12*scale*(star[i][0]*(1-p)+lance[i][0]*p);
      const y=12*scale*(star[i][1]*(1-p)+lance[i][1]*p);
      if (!i) ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();ctx.fill();
  }
}
// Bright core at the collision centre, translucent wakes behind it.
// All geometry is local to the shot; the direction is its actual velocity.
function frost(ctx, shot, tick, reduced) {
  const r = shot.radius;
  const ice = shot.familyShape === 'rear-ice';
  ctx.rotate(Math.atan2(shot.vy, shot.vx));
  const tail = ice ? 23 : 33;
  if (!reduced) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = ice ? '#5de4ff9c' : '#c5acff96';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-tail, side * (ice ? r * .9 : r * .3));
      ctx.lineTo(-r, side * r * .8);
      ctx.fill();
    }
    if (ice) {
      const drift = (tick + shot.id * 3) % 12;
      disk(ctx, -10-drift, (shot.id%2 ? 1 : -1) * (3 + drift*.3), 1.2, '#deffff');
    }
  }
  disk(ctx, 0, 0, r + 1, '#172865');
  disk(ctx, 0, 0, r, ice ? '#239eff' : '#9778ee');
  ctx.fillStyle = ice ? '#9ffaff' : '#daeeff';
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.lineTo(-1, -r*.92); ctx.lineTo(-r*2.1, 0);
  ctx.lineTo(-1, r*.92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r*.94, 0); ctx.lineTo(-2, -r*.66); ctx.lineTo(-r*1.9, 0);
  ctx.lineTo(-2, r*.28); ctx.closePath(); ctx.fill();
  if (ice) {
    ctx.fillStyle = '#487bde';
    ctx.beginPath(); ctx.moveTo(-r*1.7, 0); ctx.lineTo(-1, r*.83);
    ctx.lineTo(r*.75, 0); ctx.lineTo(-2, r*.27); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r*3, -1, r*3, 2);
  }
}

function crystal(ctx, shot, tick, reduced) {
  const r = shot.radius;
  const birth = Math.max(0, shot.starRemaining / shot.starDistance);
  const flight = 1 - birth;
  if (flight > 0) {
    const tail = (reduced ? 25 : 42) * flight;
    // The unfaceted glow is the wake. The bright point travels at the hit centre.
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? '#53dfff8c' : '#5551e1a8';
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(tail, side*r*.72);
      ctx.lineTo(tail*.54,0); ctx.fill();
    }
    ctx.strokeStyle = '#a6f9ff'; ctx.lineWidth = 1.5;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(tail*.8,0);ctx.stroke();
  }
  disk(ctx, 0, 0, r+1, '#191654');
  disk(ctx, 0, 0, r, '#3984fd');
  starLance(ctx, shot, true);
  if (flight > .5) {
    ctx.fillStyle = '#75ddff';
    ctx.beginPath(); ctx.moveTo(-r,0); ctx.lineTo(2,r*.84); ctx.lineTo(22*flight,0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r+1,-1,30*flight,2);
  }
  if (birth > 0 && !reduced) {
    ctx.rotate(tick*.12);
    ctx.strokeStyle = '#98faff';ctx.lineWidth = 1.5;
    for (const start of [0,Math.PI]) {
      ctx.beginPath();ctx.arc(0,0,r+birth*7,start,start+1.9);ctx.stroke();
    }
  }
  disk(ctx, 0, 0, 2+birth*2, '#ffffff');
}

function gravityWell(ctx, effect, tick, reduced) {
  const { x, y, radius:r, eraseRadius, pullRadius } = effect;
  ctx.translate(x,y);
  const spin = reduced ? .4 : tick*.075;
  // Indicate the attracting sector without drawing a shield around the caster.
  const edge = Math.acos(-effect.rearOffset/pullRadius);
  ctx.strokeStyle = '#65ffd36e'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0,0,pullRadius,-edge,edge); ctx.stroke();
  if (!reduced) {
    for (let i=0;i<6;i++) {
      const u = ((tick-effect.born + i*4) % 24)/24;
      const d = pullRadius - (pullRadius-eraseRadius)*u;
      const a = (i%2 ? -1 : 1) * (.19 + (i%3)*.48 + u*.23);
      ctx.strokeStyle = '#97ffe9a0'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(d*Math.cos(a),d*Math.sin(a));
      ctx.lineTo((d+8)*Math.cos(a-.035),(d+8)*Math.sin(a-.035)); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#65ecac'; ctx.lineWidth = 1.5;
  const limit = Math.acos(-effect.rearOffset/eraseRadius);
  ctx.beginPath();ctx.arc(0,0,eraseRadius,-limit,limit);ctx.stroke();
  disk(ctx,0,0,r,'#033231bd');
  disk(ctx,0,0,r*.8,'#008f699d');
  for (let i=0;i<3;i++) {
    const a=spin+i*tau/3;
    ctx.save();ctx.rotate(a);
    ctx.strokeStyle = '#83ffbd';ctx.lineWidth = 3;
    ctx.beginPath();ctx.moveTo(r*.97,0);
    ctx.bezierCurveTo(r*.72,r*.73,-r*.38,r*.76,-r*.37,0);ctx.stroke();
    if (!reduced) disk(ctx,r*.97,0,2.3,'#ffffff');
    ctx.restore();
  }
  disk(ctx,0,0,r*.57,'#efffff');
  disk(ctx,0,0,r*.51,'#020512');
  ctx.strokeStyle='#26cba1';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(0,0,r*.35,spin,spin+3.8);ctx.stroke();
  ctx.strokeStyle='#66ffd3';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(0,0,r*.94,r*.24,-.34,0,Math.PI);ctx.stroke();
  ctx.fillStyle='#70ffc5';
  ctx.fillRect(-8,-1,16,2);ctx.fillRect(-1,-7,2,14);
  disk(ctx,0,0,3.6,'#73ffc7');disk(ctx,0,0,2.5,'#ffffff');
}

// The crescent points along the current velocity, including the shallower
// second-level rebound. Everything stays within the collision circle.
function reflection(ctx, shot) {
  const r = shot.radius, large = shot.familyShape === 'vertical-orb2';
  ctx.rotate(Math.atan2(shot.vy, shot.vx));
  disk(ctx, 0, 0, r, '#07384a');
  disk(ctx, 0, 0, r-2, large ? '#15b898' : '#35ef8e');
  disk(ctx, r*.1, 0, r*.67, large ? '#8bffda' : '#eeffed');
  disk(ctx, -r*.21, 0, r*.43, large ? '#15b898' : '#36d881');
  ctx.lineCap = 'round';
  ctx.lineWidth = large ? 3 : 2;
  ctx.strokeStyle = '#fcffea';
  ctx.beginPath();
  ctx.arc(0, 0, r*.72, -1.03, 1.03);
  ctx.stroke();
  if (large) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#c5ffda';
    ctx.beginPath();
    ctx.arc(0, 0, r*.82, 1.55, tau-1.55);
    ctx.stroke();
    disk(ctx, r*.02, 0, r*.26, '#f1fff7');
  }
}

export function drawFamilyShot(ctx,shot,tick=0,reduced=false,precision=false) {
  if (shot.familyShape === 'light-line') { drawLight(ctx,shot); return true; }
  if (shot.familyShape === 'ice-lance') { drawLance(ctx,shot); return true; }
  if (shot.familyShape === 'green-veil') { drawWave(ctx,shot); return true; }
  if (shot.tidal) {
    drawFork(ctx, shot, tick, reduced);
    return true;
  }
  if (shot.lane !== undefined) {
    drawAurora(ctx, shot, tick, reduced);
    return true;
  }
  if (!['rear-bolt','rear-ice','rear-morph','rear-assist','vertical-orb1','vertical-orb2','vertical-energy'].includes(shot.familyShape)) return false;
  ctx.save();ctx.translate(shot.x,shot.y);
  if (shot.familyShape==='rear-morph' && shot.starDistance>48) {
    crystal(ctx, shot, tick, reduced);
  } else if ((shot.familyShape==='rear-bolt' || shot.familyShape==='rear-ice') && shot.radius>4) {
    frost(ctx, shot, tick, reduced);
  } else if (shot.familyShape==='rear-morph') {
    starLance(ctx,shot);
    const p=Math.max(0,Math.min(1,shot.starRemaining/shot.starDistance));
    if (p>.08) {
      ctx.rotate(reduced?.42:tick*.09);
      ctx.strokeStyle='#aaf4ff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,10*p,0,2.2);ctx.arc(0,0,10*p,Math.PI,5.34);ctx.stroke();
    }
  } else if (shot.familyShape.startsWith('rear-')) {
    ctx.rotate(Math.atan2(shot.vy,shot.vx));
    const assist=shot.familyShape==='rear-assist',ice=shot.familyShape==='rear-ice';
    const length=assist?7:ice?21:15,half=assist?3:ice?5:3;
    if (ice) {
      ctx.fillStyle='#7de8ffcc';
      for (const side of [-1,1]) {
        ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-15,side*9);
        ctx.lineTo(-11,side*3);ctx.lineTo(-20,0);ctx.fill();
      }
    } else if (!assist) {
      ctx.strokeStyle='#daaaff';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(-7,0);ctx.stroke();
    }
    ctx.fillStyle=ice?'#3445ce':'#287cc4';
    ctx.beginPath();ctx.moveTo(length,0);ctx.lineTo(length*.62,-half);
    ctx.lineTo(-length,-half*.70);ctx.lineTo(-length,half*.70);
    ctx.lineTo(length*.62,half);ctx.closePath();ctx.fill();
    ctx.fillStyle=ice?'#66dfff':'#b9f1ff';
    ctx.beginPath();ctx.moveTo(-length,-half*.7);ctx.lineTo(length*.62,-half);
    ctx.lineTo(length,0);ctx.lineTo(0,half*.48);ctx.fill();
    ctx.fillStyle='#f8ffff';
    ctx.beginPath();ctx.moveTo(-length*.88,0);ctx.lineTo(length*.55,-half*.59);
    ctx.lineTo(length*.9,0);ctx.lineTo(length*.55,half*.43);ctx.fill();
  } else if (shot.familyShape==='vertical-energy') {
    const [w,h]=shot.band;
    ctx.scale(w/44,h/14);
    ctx.beginPath();
    ctx.moveTo(-20,0);ctx.lineTo(-10,-4);ctx.lineTo(-7,3);
    ctx.lineTo(5,-4);ctx.lineTo(8,4);ctx.lineTo(20,0);
    ctx.lineJoin='round';
    for (const [width,color] of [[6,'#06483e'],[4,'#37f588'],[2,'#f2fff7']]) {
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
  } else if (precision) {
    reflection(ctx, shot);
  } else {
    const r=shot.radius;
    disk(ctx,0,0,r,shot.familyShape==='vertical-orb1'?'#169c57':'#087c69');
    const large=shot.familyShape==='vertical-orb2';
    disk(ctx,0,0,r*.86,'#46ed91');disk(ctx,0,0,r*.61,'#ecfff5');
    if (!large) disk(ctx,r*.22,r*.21,r*.37,'#66e79d');
    if(large){
      ctx.strokeStyle='#eefff9';ctx.lineWidth=1.25;
      ctx.beginPath();ctx.ellipse(0,0,r*.98,r*.46,reduced?.5:tick*.047,0,tau);ctx.stroke();
      ctx.save();
      ctx.rotate(reduced?0:tick*.074);
      for(let i=0;i<2;i++){
        ctx.scale(-1,-1);
        ctx.strokeStyle='#005447';ctx.lineWidth=r*.115;
        ctx.beginPath();ctx.arc(0,0,r*.72,.13,1.94);ctx.stroke();
        disk(ctx,r*.68,0,r*.11,'#fff');
      }
      ctx.restore();
    }
    disk(ctx,-r*.16,-r*.16,r*.27,'#ffffff');
  }
  ctx.restore();return true;
}

function gravityBounds(ctx, effect) {
  const { x, y, radius, eraseRadius, pullRadius, rearOffset } = effect;
  ctx.save();
  ctx.translate(x, y);
  if (effect.kind === 'body-wave') {
    // The broad veil is decorative. Mark just the close-range damage.
    ctx.strokeStyle = '#adffd7a8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.stroke();
  } else if (effect.moving) {
    // Erasure is clipped at the rear. The outer broken line is the
    // attraction limit, not a guarantee a particular bullet will be caught.
    const mouth = Math.acos(-rearOffset / eraseRadius);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#74ffcfce';
    ctx.beginPath();
    const endY = eraseRadius * Math.sin(mouth);
    ctx.moveTo(-rearOffset, 6 - endY);
    ctx.arc(0, 0, eraseRadius, -mouth, mouth);
    ctx.lineTo(-rearOffset, endY - 6);
    ctx.stroke();
    const reach = Math.acos(-rearOffset / pullRadius);
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = '#9ff9ff78';
    ctx.beginPath();
    ctx.arc(0, 0, pullRadius, -reach, reach);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFamilyEffect(ctx,effect,reduced=false,tick=0,precision=false) {
  if (effect.familyShape === 'green-veil' && ['pulse','body-wave'].includes(effect.kind)) {
    drawVeil(ctx, effect);
    if (precision) gravityBounds(ctx, effect);
    return true;
  }
  if (effect.familyShape!=='vertical-energy'||!['body-wave','pulse'].includes(effect.kind)) return false;
  ctx.save();
  const {x,y,radius:r}=effect;
  if (effect.kind==='pulse' && effect.eraseRadius) {
    if (effect.moving) drawWell(ctx, effect, tick, reduced);
    else gravityWell(ctx, effect, tick, reduced);
  } else if (effect.kind==='pulse') {
    if (effect.pullRadius) {
      ctx.strokeStyle='#58c4a44d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,effect.pullRadius,0,tau);ctx.stroke();
    }
    disk(ctx,x,y,r,'#070b1e');disk(ctx,x,y,r*.83,'#06392f');
    disk(ctx,x,y,r*.64,'#070b1e');
    disk(ctx,x,y,r*.29,'#34d68b');disk(ctx,x,y,r*.19,'#ecfff8');
    ctx.strokeStyle='#cfffe2';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.ellipse(x,y,r*.84,r*.3,reduced?.5:-tick*.066,0,tau);ctx.stroke();
    ctx.strokeStyle='#69fabc';ctx.lineWidth=2;
    const spin=reduced ? .15 : .15+tick*.078;
    for (const start of [spin,Math.PI+spin]) {
      ctx.beginPath();ctx.arc(x,y,r-1,start,start+1.8);ctx.stroke();
    }
  } else {
    ctx.beginPath();ctx.arc(x,y,r-2,0,tau);
    ctx.strokeStyle='#045043';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#53f5a8';ctx.lineWidth=2;ctx.stroke();
    if (!reduced) {
      ctx.beginPath();
      for(let i=0;i<=24;i++){
        const a=i*Math.PI/12, d=r*(i%2?.96:.76);
        const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
        if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.lineJoin='round';ctx.strokeStyle='#07643e';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle='#e4fff3';ctx.lineWidth=2;ctx.stroke();
    }
  }
  ctx.restore();return true;
}
