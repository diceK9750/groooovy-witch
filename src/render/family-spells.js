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
    ctx.scale(w/44,h/14);
    ctx.beginPath();
    ctx.moveTo(-20,0);ctx.lineTo(-10,-4);ctx.lineTo(-7,3);
    ctx.lineTo(5,-4);ctx.lineTo(8,4);ctx.lineTo(20,0);
    ctx.lineJoin='round';
    for (const [width,color] of [[6,'#06483e'],[4,'#37f588'],[2,'#f2fff7']]) {
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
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
    disk(ctx,x,y,r,'#070b1e');disk(ctx,x,y,r*.83,'#101a48');
    disk(ctx,x,y,r*.64,'#070b1e');
    disk(ctx,x,y,r*.29,'#4ed6c5');disk(ctx,x,y,r*.19,'#ecfff8');
    ctx.strokeStyle='#69fabc';ctx.lineWidth=2;
    for (const start of [.15,Math.PI+.15]) {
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
