// New procedural effects based on user observations. No original assets copied.
const tau=2*Math.PI;
function disk(ctx,x,y,r,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function starLance(ctx,shot) {
  const p=1-Math.max(0,Math.min(1,shot.starRemaining/shot.starDistance));
  const star=[[-1,0],[-.25,-.25],[0,-1],[.25,-.25],[1,0],[.25,.25],[0,1],[-.25,.25]];
  const lance=[[-2.6,0],[-.8,-.24],[.4,-.42],[1.2,-.27],[1.5,0],[1.2,.27],[.4,.42],[-.8,.24]];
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
export function drawFamilyShot(ctx,shot,tick=0,reduced=false) {
  if (!['rear-bolt','rear-ice','rear-morph','rear-assist','vertical-orb1','vertical-orb2','vertical-energy'].includes(shot.familyShape)) return false;
  ctx.save();ctx.translate(shot.x,shot.y);
  if (shot.familyShape==='rear-morph') {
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

export function drawFamilyEffect(ctx,effect,reduced=false,tick=0) {
  if (effect.familyShape!=='vertical-energy'||!['body-wave','pulse'].includes(effect.kind)) return false;
  ctx.save();
  const {x,y,radius:r}=effect;
  if (effect.kind==='pulse') {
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
