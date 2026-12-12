// Offline rebuild from the original cutouts and source paintings. Does not update the release.
const path=require('node:path');
const fs=require('node:fs');
const sources=path.join(__dirname,'../docs/creative-v1.2.44/sources')+path.sep;
const out=fs.mkdtempSync(path.join(process.cwd(),'art-'))+path.sep;
console.log(out);
async function sprites(){
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),fs=require('fs');

const {artFrames}=require('../data/asset-frames.js');
const TAU=Math.PI*2, ink='#210e39', ivory='#fff6d9';
const pen=(ctx,c)=>ctx.fillStyle=c;
function poly(ctx,c,p){pen(ctx,c);ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(Math.round(p[i]),Math.round(p[i+1]));ctx.closePath();ctx.fill()}
function star(ctx,x,y,r,c=ivory){
 const pts=[];for(let i=0;i<8;i++){let a=i*TAU/8,rad=i%2?r*.32:r;pts.push(x+rad*Math.cos(a),y+rad*Math.sin(a))}
 poly(ctx,c,pts)
}
function ring(ctx,x,y,r,c,w=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
async function pack(canvas,path,colours=192){
 const b=canvas.toBuffer('image/png');
 await sharp(b).png({palette:true,colours,dither:0,effort:6}).toFile(path)
}
async function cut(file,x,y,w,h,W,H,cutoff=136){
 const a=await sharp(sources+file+'.png').extract({left:x,top:y,width:w,height:h}).resize(W,H,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 for(let n=3;n<a.length;n+=4)a[n]=a[n]>cutoff?255:0;
 const b=await sharp(a,{raw:{width:W,height:H,channels:4}}).modulate({saturation:1.14}).sharpen(.55).png().toBuffer();
 return loadImage(b)
}
function explode(c,x,y,r,n,total,big){
 const t=(n+1)/total;
 if(n<2){ring(c,x,y,r*t,'#ffdf88',big?4:2);star(c,x,y,r*.55*(1-t),'#fff4d2')}
 for(let k=0;k<(big?23:8);k++){
  let a=k*2.39996,dist=r*Math.sqrt(t)*(.51+(k%5)*.12);
  star(c,x+Math.cos(a)*dist,y+Math.sin(a)*dist+3*t,(big?11:5)*(1-.72*t),['#ffe976','#fff9cf','#ff8862','#ffbfce'][k%4])
 }
}
function glyph(c,id,n){
 const red=['#ff6239','#ffbc32','#fff8b2'],blue=['#4c7afb','#34e6ff','#e9ffff'],purple=['#9d60fd','#ef9bff','#fff9ab'];
 const family=id[0],lv=+id[1];
 if(lv){
  const pal=family==='F'?red:family==='R'?blue:purple;
  if(family==='V'){
   if(lv>1){poly(c,ink,[0,16,16,1,32,16,16,31]);poly(c,pal[0],[2,16,16,5,30,16,16,27])}
   star(c,16,16,15,ink);star(c,16,16,13,pal[1]);star(c,16,16,9,pal[2]);
   if(lv===3){star(c,6,13,4);star(c,26,19,4)}
  }else{
   if(family==='R'){c.translate(32,0);c.scale(-1,1)}
   poly(c,ink,[0,6,15,9,21,6,32,16,21,26,14,23,0,26,6,16]);
   poly(c,pal[0],[2,8,17,12,21,8,30,16,21,24,17,20,2,24,9,16]);
   poly(c,pal[1],[4,16,21,10,29,16,21,22]);poly(c,pal[2],[10,16,21,12,27,16,21,20]);
   if(lv>=2){poly(c,pal[1],[4,0,17,5,21,10,12,8]);poly(c,pal[1],[4,32,17,27,21,22,12,24])}
   if(lv===3)star(c,16,16,11);
  }
 }else if(['F','R','V','RATE','ENE'].includes(id)){
  const b={F:'#ff753d',R:'#4deaff',V:'#f292fa',RATE:'#ffe06c',ENE:'#66ffc3'}[id];
  for(let j of [15,13,10])poly(c,j===15?ink:j===13?b:'#272041',[16-j,16,16-j*.7,16-j*.78,16,16-j,16+j*.7,16-j*.78,16+j,16,16+j*.7,16+j*.78,16,16+j,16-j*.7,16+j*.78]);
  const pattern={F:'1111100100100',R:'110101110101101',V:'101101101101010',RATE:'010101010100111',ENE:'011110010011010'}[id];
  const pattern2={F:'111100110100100',RATE:'001010100010100',ENE:'011110010011110'}[id]||pattern;
  for(let k=0;k<15;k++)if(pattern2[k]==='1'){pen(c,b);c.fillRect(11+k%3*4,9+Math.floor(k/3)*3,3,3)}
  star(c,23,6,4);
 }else if(['normal','fire','freeze','rock'].includes(id)){
  const col={normal:'#ff277d',fire:'#ff5630',freeze:'#54dbff',rock:'#ff9457'}[id];
  for(let r of [15,12,8]){c.beginPath();c.arc(16,16,r,0,TAU);pen(c,r===15?ink:r===12?col:'#fff3dc');c.fill()}
  if(id==='freeze')star(c,16,16,15,'#94f7ff');
  if(id==='rock')poly(c,'#ad473a',[8,12,18,7,24,18,12,23]);
  if(id==='fire')poly(c,'#ffb632',[13,10,31,1,20,17,31,29,8,20]);
  star(c,13,12,6)
 }else if(id==='kill')explode(c,16,16,14,n,6);
 else{const col={bomb:'#ffd05e',pickup:'#8bffeb',hit:'#ff5c89',laser:'#ff9586'}[id];ring(c,16,16,5+n*1.8,col,2);for(let j=0;j<5;j++){let a=j*TAU/5+n*.25;star(c,16+Math.cos(a)*(6+n),16+Math.sin(a)*(6+n),5-.5*n,j%2?ivory:col)}}
}
function witch(c,p,state,n){
 const d=[0,-1,-2,-1,0,1][n],hit=state==='hit',cast=['front','rear','vertical'].includes(state);
 const dx=hit?-3:state==='front'&&n===0?-1:0;
 if(state==='bomb')ring(c,36,33,23+n,'#ffe3a0',2);
 // frame-locked face and broom, localized secondary motion on loose ponytail tips
 c.drawImage(p,0,0,19,36,4+dx,1+d,19,36);
 c.drawImage(p,19,0,43,36,23+dx,1,43,36);
 c.drawImage(p,0,36,62,22,4+dx,37,62,22);
 if(cast){
  const point={front:[61,42],rear:[11,43],vertical:[39,8]}[state];
  star(c,...point,[5,8,6,4][n],{front:'#ff9040',rear:'#4cdeff',vertical:'#e296ff'}[state]);star(c,...point,[3,5,4,2][n])
 }
 if(hit||state==='freeze'){c.globalCompositeOperation='source-atop';pen(c,hit?'#ff526377':'#6af4ffa8');c.fillRect(0,0,72,64);c.globalCompositeOperation='source-over';star(c,10+13*n,12,6)}
 if(state==='bomb')for(let k=0;k<4;k++){let a=k*TAU/4+n*.23;star(c,36+29*Math.cos(a),32+25*Math.sin(a),4)}
}
async function atlas(){
 const sprites={P001:await loadImage(sources+'witch1.png'),B01:await cut('guardians',0,0,880,808,116,109),B02:await cut('guardians',990,0,952,808,144,116)};
 for(let i=0;i<16;i++){
  const start=Math.floor((i%4)*313.5),top=Math.floor(Math.floor(i/4)*313.5);
  sprites[i===15?'O01':'E'+String(i+1).padStart(2,'0')]=await cut('creatures',start,top,313,313,44,44,116)
 }
 const sheets={actors:createCanvas(1024,726),bosses:createCanvas(1024,1980),magic:createCanvas(1024,72)};
 for(const [id,meta] of Object.entries(artFrames)){
 const a=sheets[meta.sheet].getContext('2d');
 for(const [state,frames] of Object.entries(meta.states))frames.forEach(([x,y,w,h],n)=>{
 const tile=createCanvas(w,h),c=tile.getContext('2d');c.imageSmoothingEnabled=false;
 const p=sprites[id],cx=w/2,cy=h/2,big=id.startsWith('B');
 if(id==='P001')witch(c,p,state,n);
 else if(!p)glyph(c,id,n);
 else if(state==='death'){
  if(n<2){c.globalAlpha=.65-n*.27;c.drawImage(p,cx-p.width/2,cy-p.height/2);c.globalAlpha=1}
  explode(c,cx,cy,cy-3,n,frames.length,big);
 }else if(id==='O01'){c.drawImage(p,-3,-3,54,54)}
 else{
 const phase=Math.sin(TAU*n/frames.length),swing=Math.round(phase*(big?3:1.5));
 const charge=state.includes('-')||state==='warning',shift=charge?-n:0;
 c.save();c.translate(cx+shift,cy+swing);
 if(big||['E02','E03','E04','E05','E06','E07'].includes(id)){
  // Wing beat: delineate distal feathers from the torso; the head remains on its mount.
  const u=Math.floor(p.width*.58),v=Math.floor(p.height*.46);
  c.drawImage(p,0,0,u,p.height,-p.width/2,-p.height/2,u,p.height);
  c.drawImage(p,u,v,p.width-u,p.height-v,u-p.width/2,v-p.height/2,p.width-u,p.height-v);
  const lift=Math.round(phase*(big?5:3));
  c.drawImage(p,u,0,p.width-u,v,u-p.width/2,-p.height/2-lift,p.width-u,v+lift);
 }else c.drawImage(p,-p.width/2,-p.height/2);
 if(big&&state[1]!=='1'){c.globalCompositeOperation='source-atop';pen(c,state[1]==='2'?'#ae62ee36':'#ff613754');c.fillRect(-cx,-cy,w,h);c.globalCompositeOperation='source-over'}
 if(charge){const r=big?10+n*2:5+n;star(c,-cx*.65,-4,r+2,ink);star(c,-cx*.65,-4,r,state.includes('laser')?'#fd526d':'#ffc855');star(c,-cx*.65,-4,r*.58)}
 if(big){const rune=state[1]==='3'?'#ff8c5c':state[1]==='2'?'#ffa1e2':'#78f8ff';for(let j=0;j<+state[1];j++)star(c,-8+j*10,cy-12,4,rune)}
 c.restore()
 }
 a.drawImage(tile,x,y)
 })
 }
 await Promise.all(Object.entries(sheets).map(([id,c])=>pack(c,out+id+'.png',256)));
}

 await atlas();
}
async function layers(){
const sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas');

let seed=144;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function polygon(c,color,p){c.beginPath();for(let j=0;j<p.length;j+=2)c.lineTo(Math.round(p[j]),Math.round(p[j+1]));c.closePath();c.fillStyle=color;c.fill()}
async function make(stage){
 const day=stage===1,sy=day?0:627;
 const landscape=await sharp(sources+'realms.png').extract({left:0,top:sy,width:1254,height:627}).resize(480,270,{fit:'fill'}).toBuffer();
 const subject=await loadImage(landscape);
 const src=await loadImage(sources+'realms.png');
 for(let i=1;i<=4;i++){
 const can=createCanvas(i===1?960:480,270),c=can.getContext('2d');
 if(i===1){
  c.drawImage(subject,0,0);c.save();c.translate(960,0);c.scale(-1,1);c.drawImage(subject,0,0);c.restore();
  const gr=c.createLinearGradient(0,20,0,270);
  for(const [u,v] of [[0,.22],[.32,.51],[.68,.51],[1,.22]])gr.addColorStop(u,day?'rgba(24,45,82,'+v+')':'rgba(12,9,46,'+(v-.08)+')');
  c.fillStyle=gr;c.fillRect(0,0,960,270)
 }else if(i===2){
  for(let j=0;j<40;j++){
   let x=rnd()*480,y=40+rnd()*215,sz=2+Math.floor(rnd()*3);
   c.fillStyle=day?'#fff1b452':'#97ddff8a';c.fillRect(x|0,y|0,1,1);
   if(j%4===0){c.fillRect(x-sz/2|0,y|0,sz,1);c.fillRect(x|0,y-sz/2|0,1,sz)}
  }
  for(let j=0;j<16;j++){
   const y=145+rnd()*105,x=rnd()*480,w=25+rnd()*96;
   for(const o of [x-480,x]){
    const g=c.createRadialGradient(o,y,0,o,y,w);g.addColorStop(0,day?'#f4deff30':'#94a4ff30');g.addColorStop(1,'#e0eaff00');
    c.fillStyle=g;c.fillRect(o-w,y,2*w,2+rnd()*6)
   }
  }
 }else if(i===3){
  const mask=day?[0,492,88,466,98,424,132,414,224,450,257,443,280,428,316,442,340,472,359,446,395,440,420,454,438,488,469,481,510,490,555,472,591,469,638,488,692,493,711,511,701,567,638,574,630,627,0,627]:[0,430,46,451,55,391,78,448,116,412,145,496,181,472,220,422,198,502,257,469,310,491,325,563,362,542,375,565,406,618,504,627,0,627];
  c.save();c.translate(day?45:200,day?186:182);c.scale(.42,.42);c.translate(0,-380);
  c.beginPath();for(let j=0;j<mask.length;j+=2)c.lineTo(mask[j],mask[j+1]);c.closePath();c.clip();
  c.drawImage(src,0,-sy);c.fillStyle=day?'#27174468':'#25185755';c.fillRect(0,0,1254,627);c.restore();
  c.fillStyle=day?'#283755':'#191642';c.fillRect(day?45:200,229,2,41)
 }else{
  for(let j=0;j<27;j++){
   const x=6+Math.floor(rnd()*464),y=237+Math.floor(rnd()*38),r=5+rnd()*10;
   if(day){
    polygon(c,'#17304e',[x-4,270,x,y,x+3,270]);
    for(let k=0;k<8;k++){
     const u=x+rnd()*24-12,v=y+rnd()*23;
     polygon(c,k%2?'#19385a':'#215575',[u-r,v+2,u,v-r*.42,u+r,v-6,u+2,v+4]);
     if(k%3===0){c.fillStyle='#a34b84';c.fillRect(u|0,v|0,5,4);c.fillStyle='#ffbdcb';c.fillRect(u|0,v|0,3,2)}
    }
   }else{
    polygon(c,'#192052',[x-r,270,x-r*.5,y+7,x+2,y-4,x+r*.65,y+9,x+r,270]);
    polygon(c,'#4555a8',[x-r*.5,270,x+2,y-4,x+4,y+7,x,270]);polygon(c,'#62bee0',[x-r*.5,y+7,x+2,y-4,x+4,y+7])
   }
  }
  for(let j=0;j<19;j++){const x=rnd()*480,y=30+rnd()*200;polygon(c,day?'#ffc4d88f':'#81e9fe82',[x,y,x+3,y+1,x+2,y+2,x-1,y+2])}
 }
 await sharp(can.toBuffer('image/png')).png({palette:true,colours:i===1?192:96,dither:0}).toFile(out+'bg'+stage+'-'+i+'.png')
 }
}

 await make(1);
 await make(2);
}
async function foreground(){
 const sharp=require('sharp');

const pic=await sharp(sources+'girls.png').extract({left:512,top:0,width:512,height:524}).resize(224,232,{fit:'fill'}).ensureAlpha().raw().toBuffer();
for(let n=3;n<pic.length;n+=4)pic[n]=pic[n]>241?255:0;
await sharp(pic,{raw:{width:224,height:232,channels:4}}).png({palette:true,colours:192,dither:0}).toFile(out+'lumina.png');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const scene=await loadImage(sources+'realms.png');
for(let stage of [1,2]){
 const base=out+'bg'+stage+'-';
 const c=createCanvas(480,270),ctx=c.getContext('2d');
 ctx.save();
 // A vignette of the nearby terrace or the foot of the citadel. Feather the cut edges.
 const y=stage===1?407:627+358;
 ctx.drawImage(scene,0,y,stage===1?680:555,stage===1?220:269,0,200,240,82);
 ctx.globalCompositeOperation='destination-in';
 let grad=ctx.createLinearGradient(0,200,0,267);grad.addColorStop(0,'#0000');grad.addColorStop(.52,'#000a');grad.addColorStop(1,'#000');ctx.fillStyle=grad;ctx.fillRect(0,0,480,270);
 grad=ctx.createLinearGradient(0,0,240,0);for(const [x,b] of [[0,'#0000'],[.2,'#000'],[.8,'#000'],[1,'#0000']])grad.addColorStop(x,b);
 ctx.fillStyle=grad;ctx.fillRect(0,0,480,270);ctx.restore();
 ctx.save();ctx.translate(480,0);ctx.scale(-1,1);ctx.drawImage(c,0,0,240,270,0,0,240,270);ctx.restore();
 await sharp(c.toBuffer('image/png')).png({palette:true,colours:128,dither:0}).toFile(base+'3.png');
 const near=await loadImage(base+'4.png');ctx.clearRect(0,0,480,270);ctx.drawImage(near,0,stage===1?18:9);
 if(stage===1){
  for(let k=0;k<110;k++){
   const x=11+k*37%458,y=256+Math.round(Math.sin(x*.035)*5)+k*17%12;
   for(let i=0;i<5;i++){
    const a=i*1.2566;ctx.fillStyle=['#632956','#a03967','#9f3c75','#54254e','#cc6197'][i];ctx.fillRect(x+Math.round(Math.cos(a)*3),y+Math.round(Math.sin(a)*3),4,4)
   }
   ctx.fillStyle='#f9c289';ctx.fillRect(x+1,y+1,2,2);
  }
 }
 await sharp(c.toBuffer('image/png')).png({palette:true,colours:112,dither:0}).toFile(base+'4.png')
}

}
(async()=>{await sprites();await layers();await foreground()})().catch(e=>{console.error(e);process.exitCode=1});
