// Original artwork drawn procedurally; no pixels or assets copied from the PS game.
// Keep the hot core on the swept circle. Only translucent fire trails behind it.
function bolt(ctx, radius, flicker) {
  ctx.beginPath();
  ctx.moveTo(-32 - 4 * flicker, -3);
  ctx.quadraticCurveTo(-19, -2, -12, -6);
  ctx.quadraticCurveTo(radius + 2, -10, radius + 2, 0);
  ctx.quadraticCurveTo(radius + 2, 10, -13, 6);
  ctx.lineTo(-27 + 4 * flicker, 5);
  ctx.lineTo(-19, 1);
  ctx.closePath();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#68132dcc';
  ctx.stroke();
  ctx.fillStyle = '#ff5626be';
  ctx.fill();
  ctx.fillStyle = '#ffa829dd';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-4, -5);
  ctx.lineTo(3, 0);
  ctx.lineTo(-4, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = '#ffcc39';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fffde2';
  ctx.fill();
}

// The crescent is inscribed in a rectangular band. Give the two open
// corners a short rim so a grazing hit reads even on bright scenery.
function crescentEdges(ctx) {
  ctx.fillStyle = '#ff9f302b';
  ctx.fillRect(-22, -20, 44, 40);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(-20, side * 19);
    ctx.quadraticCurveTo(9, side * 20, 21, side * 16);
    ctx.quadraticCurveTo(21, side * 11, 17, side * 8);
  }
  ctx.strokeStyle = '#671931a8';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#ffe7a4c9';
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

export function drawFrontShot(ctx,shot,tick=0,reduced=false,precision=false) {
  if (!['front-bolt','front-crescent'].includes(shot.frontShape)) return false;
  ctx.save();
  ctx.translate(shot.x,shot.y);
  const flicker = reduced ? 0 : Math.sin(tick*.45 + shot.x*.017);
  if (precision && shot.frontShape === 'front-bolt') {
    bolt(ctx, shot.radius, flicker);
  } else if (shot.frontShape === 'front-bolt') {
    ctx.fillStyle='#ff7a23a3';
    ctx.beginPath();ctx.moveTo(-32-5*flicker,-5);ctx.lineTo(0,0);
    ctx.lineTo(-27+4*flicker,5);ctx.lineTo(-17,0);ctx.fill();
    // Bright small horizontal firebolt; tail is a purely decorative glow.
    ctx.fillStyle='#d94636';
    ctx.beginPath();
    ctx.moveTo(-21,0); ctx.quadraticCurveTo(-8,-9,4,-8);
    ctx.quadraticCurveTo(18,-7,20,0); ctx.quadraticCurveTo(18,7,4,8);
    ctx.quadraticCurveTo(-8,9,-21,0); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ffac29';
    ctx.beginPath();
    ctx.moveTo(-16,0);ctx.lineTo(3,-7);ctx.lineTo(18,-1);ctx.lineTo(3,7);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff5b3';
    ctx.beginPath(); ctx.ellipse(7,0,10,5,0,0,Math.PI*2); ctx.fill();
  } else {
    const w=shot.band[0]/2,h=shot.band[1]/2;
    ctx.scale(w/22,h/20);
    if (precision) crescentEdges(ctx);
    ctx.lineWidth=2.3;
    ctx.strokeStyle='#ffaf49b0';
    ctx.beginPath();ctx.moveTo(-21,-14);
    ctx.quadraticCurveTo(-5+2*flicker,0,-21,14);ctx.stroke();
    const rim=ctx.createLinearGradient(0,-20,0,20);
    rim.addColorStop(0,'#ec5130');rim.addColorStop(.5,'#ffcf36');rim.addColorStop(1,'#ec5130');
    ctx.fillStyle=rim;
    ctx.beginPath();
    ctx.moveTo(-22,-20);
    ctx.quadraticCurveTo(15,-18,22,0);
    ctx.quadraticCurveTo(15,18,-22,20);
    ctx.quadraticCurveTo(2,0,-22,-20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#8b2a3c';ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='#fff2a5';ctx.lineWidth=1;ctx.stroke();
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

// The beam length is dynamic, but its gradient and round caps are constant.
// Reuse a single strip at 4x, retaining the existing silhouette and colours.
let rayTexture;
function rayFill(width) {
  const size = width * 4;
  if (rayTexture?.height === size) return rayTexture;
  rayTexture = document.createElement('canvas');
  rayTexture.width = size + 4;
  rayTexture.height = size;
  const paint = rayTexture.getContext('2d', { willReadFrequently:true });
  const flame=paint.createLinearGradient(0,0,0,size);
  for(const [offset,color] of [[0,'#80213e'],[.14,'#f73325'],[.36,'#ff991c'],[.5,'#fff2a1'],
    [.64,'#ffad28'],[.86,'#ec3e23'],[1,'#80213e']])flame.addColorStop(offset,color);
  paint.lineWidth = size;
  paint.lineCap = 'round';
  paint.strokeStyle = flame;
  paint.beginPath();
  paint.moveTo(size / 2, size / 2);
  paint.lineTo(size / 2 + 4, size / 2);
  paint.stroke();
  return rayTexture;
}

export function drawFrontBeam(ctx,effect,tick=0,reduced=false,precision=false) {
  if (effect.frontShape !== 'front-ray') return false;
  ctx.save();
  ctx.lineCap='round';
  const {x,y,endX,width}=effect;
  const half=width/2;
  // Keep the original round caps. All flowing highlights stay inside the ray.
  if (endX > x) {
    const texture = rayFill(width);
    const size = texture.height, cap = size / 2;
    ctx.drawImage(texture,0,0,cap,size,x-half,y-half,half,width);
    ctx.drawImage(texture,cap,0,4,size,x,y-half,endX-x,width);
    ctx.drawImage(texture,cap+4,0,cap,size,endX,y-half,half,width);
  }
  if (precision) {
    // endX is clipped by combat. Keep the terminal arc inside its round cap.
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = '#481533';
    ctx.beginPath();
    ctx.arc(x, y, half, Math.PI/2, Math.PI*1.5);
    ctx.arc(endX, y, half, -Math.PI/2, Math.PI/2);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fffac3';
    ctx.beginPath();
    ctx.arc(endX, y, half-2, -Math.PI/2, Math.PI/2);
    ctx.stroke();
  }
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,y);
  ctx.lineWidth=width*.21;ctx.strokeStyle='#fffbd4';ctx.stroke();
  if (!reduced) {
    for(const side of [-1,1]) {
      const offset=(tick*8+(side>0?45:0))%92;
      ctx.fillStyle='#fff39bda';
      for(let i=x+offset;i<endX;i+=92){
        const span=Math.min(71,endX-i);
        ctx.beginPath();ctx.moveTo(i,y+side*half*.27);
        ctx.lineTo(i+span*.76,y+side*half*.63);
        ctx.lineTo(i+span,y+side*half*.28);
        ctx.lineTo(i+span*.74,y+side*half*.39);
        ctx.closePath();ctx.fill();
      }
    }
  }
  ctx.fillStyle='#fffbd4';
  if (!reduced) {
    const head=half*(.7+.12*Math.sin(tick*.54));
    ctx.strokeStyle='#ffe874';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.ellipse(x,y,head*.55,head,0,0,Math.PI*2);ctx.stroke();
  }
  for (const px of [x,endX]) {
    ctx.beginPath();ctx.moveTo(px-half*.74,y);ctx.lineTo(px,y-half*.8);
    ctx.lineTo(px+half*.74,y);ctx.lineTo(px,y+half*.8);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  return true;
}
