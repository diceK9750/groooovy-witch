// New procedural effects based on user observations. No original assets copied.
const tau=2*Math.PI;
function disk(ctx,x,y,r,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function starLance(ctx,shot) {
  const p=1-Math.max(0,Math.min(1,shot.starRemaining/shot.starDistance));
  const star=[[-1,0],[-.25,-.25],[0,-1],[.25,-.25],[1,0],[.25,.25],[0,1],[-.25,.25]];
  const lance=[[-2.6,0],[-.8,-.24],[.4,-.42],[1.2,-.27],[1.5,0],[1.2,.27],[.4,.42],[-.8,.24]];
  for (const [scale,color] of [[1,'#4bceff'],[.73,'#e6fcff']]) {
    ctx.fillStyle=color;ctx.beginPath();
    for (let i=0;i<8;i++) {
      const x=12*scale*(star[i][0]*(1-p)+lance[i][0]*p);
      const y=12*scale*(star[i][1]*(1-p)+lance[i][1]*p);
      if (!i) ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();ctx.fill();
  }
}
export function drawFamilyShot(ctx,shot) {
  if (!['rear-bolt','rear-ice','rear-morph','rear-assist','vertical-orb1','vertical-orb2','vertical-energy'].includes(shot.familyShape)) return false;
  ctx.save();ctx.translate(shot.x,shot.y);
  if (shot.familyShape==='rear-morph') {
    starLance(ctx,shot);
  } else if (shot.familyShape.startsWith('rear-')) {
    ctx.rotate(Math.atan2(shot.vy,shot.vx));
    const assist=shot.familyShape==='rear-assist',ice=shot.familyShape==='rear-ice';
    const length=assist?7:ice?21:15,half=assist?3:ice?5:3;
    ctx.fillStyle=ice?'#637cff':'#a6ddff';
    ctx.beginPath();ctx.moveTo(length,0);ctx.lineTo(length*.62,-half);
    ctx.lineTo(-length,-half*.70);ctx.lineTo(-length,half*.70);
    ctx.lineTo(length*.62,half);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f1fcff';ctx.fillRect(-length*.80,-half*.42,length*1.55,half*.84);
  } else if (shot.familyShape==='vertical-energy') {
    const [w,h]=shot.band;
    ctx.fillStyle='#16a75a';ctx.beginPath();ctx.ellipse(0,0,w/2,h/2,0,0,tau);ctx.fill();
    ctx.fillStyle='#d7fff0';ctx.beginPath();ctx.ellipse(0,0,w*.29,h*.27,0,0,tau);ctx.fill();
  } else {
    const r=shot.radius;
    disk(ctx,0,0,r,shot.familyShape==='vertical-orb1'?'#169c57':'#087c69');
    disk(ctx,0,0,r*.82,'#57efad');disk(ctx,0,0,r*.61,'#ecfff5');
    disk(ctx,-r*.16,-r*.16,r*.27,'#ffffff');
  }
  ctx.restore();return true;
}

export function drawFamilyEffect(ctx,effect,reduced=false) {
  if (effect.familyShape!=='vertical-energy'||!['body-wave','pulse'].includes(effect.kind)) return false;
  ctx.save();
  const {x,y,radius:r}=effect;
  if (effect.kind==='pulse') {
    if (effect.pullRadius) {
      ctx.strokeStyle='#58c4a44d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,effect.pullRadius,0,tau);ctx.stroke();
    }
    disk(ctx,x,y,r,'#080d23');disk(ctx,x,y,r*.83,'#111f5c');
    disk(ctx,x,y,r*.29,'#4ed6c5');disk(ctx,x,y,r*.19,'#ecfff8');
  } else {
    ctx.strokeStyle='#53e3a5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke();
    if (!reduced) {
      ctx.strokeStyle='#e4fff3';ctx.beginPath();
      for(let i=0;i<=16;i++){const a=i*Math.PI/8,d=r*(i%2?.91:.70),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py)}
      ctx.stroke();
    }
  }
  ctx.restore();return true;
}
