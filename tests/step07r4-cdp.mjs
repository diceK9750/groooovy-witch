// Isolated loopback CDP transport adapted from cd3d522, tests/step07r3f-residual-direct-browser.mjs.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

function allowedUrl(url,origin){return url==='about:blank'||url.startsWith('data:')||url.startsWith('blob:'+origin+'/')||url===origin||url.startsWith(origin+'/');}

// CDP reads diagnostics; the only game controls are real CDP keyboard/mouse events.
export async function attachBrowser(exe,profile,origin,stats){
  await mkdir(profile);const args=['--headless=new','--window-size=1280,800','--disable-background-networking','--disable-sync','--disable-component-update','--no-proxy-server','--no-default-browser-check','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'];
  const child=spawn(exe,args,{stdio:'ignore',windowsHide:true});let childError=null,ws,id=0,closed=false;
  const pending=new Map();child.on('error',()=>{childError='BROWSER_LAUNCH_ERROR';});
  const cleanup=async()=>{if(closed)return;closed=true;
    if(ws?.readyState===WebSocket.OPEN){try{await send('Browser.close',{},1500);}catch{}ws.close();}
    if(child.pid&&child.exitCode===null){await Promise.race([new Promise(done=>child.once('exit',done)),wait(1600)]);if(child.exitCode===null){child.kill();await wait(500);}}
    for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('CDP_CLOSED'));}pending.clear();
  };
  function send(method,params={},timeout=8000){return new Promise((done,reject)=>{if(!ws||ws.readyState!==WebSocket.OPEN)return reject(new Error('CDP_NOT_OPEN'));
    const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(new Error('CDP_TIMEOUT'));},timeout);
    pending.set(n,{done,reject,timer});try{ws.send(JSON.stringify({id:n,method,params}));}catch(e){clearTimeout(timer);pending.delete(n);reject(e);}
  });}
  async function until(fn,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(childError)throw Error(childError);const v=await fn();if(v)return v;await wait(35);}throw Error('WAIT_TIMEOUT');}
  try{
    const port=await until(async()=>{const v=await readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>null);return v&&Number(v.split(/\r?\n/)[0]);},20000);
    assert.ok(Number.isInteger(port)&&port>0&&port<=65535);
    const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(5000)})).json();
    const tab=tabs.find(x=>x.type==='page');assert.ok(tab?.webSocketDebuggerUrl?.startsWith(`ws://127.0.0.1:${port}/`));
    ws=new WebSocket(tab.webSocketDebuggerUrl);
    ws.addEventListener('message',event=>{
      let packet;try{packet=JSON.parse(event.data);}catch{stats.pageErrors++;return;}
      if(packet.id){const p=pending.get(packet.id);if(p){pending.delete(packet.id);clearTimeout(p.timer);if(packet.error)p.reject(new Error('CDP_RESPONSE_ERROR'));else p.done(packet.result);}return;}
      const q=packet.params??{};
      if(packet.method==='Runtime.exceptionThrown'||(packet.method==='Log.entryAdded'&&q.entry?.level==='error')||(packet.method==='Runtime.consoleAPICalled'&&q.type==='error'))stats.pageErrors++;
      if(packet.method==='Network.requestWillBeSent'&&!allowedUrl(q.request.url,origin))stats.externalRequests++;
      if(packet.method==='Fetch.requestPaused'){
        const allow=allowedUrl(q.request.url,origin);if(!allow)stats.externalRequests++;
        send(allow?'Fetch.continueRequest':'Fetch.failRequest',allow?{requestId:q.requestId}:{requestId:q.requestId,errorReason:'BlockedByClient'}).catch(()=>{stats.inputErrors++;});
      }
    });
    await new Promise((done,reject)=>{const t=setTimeout(()=>reject(Error('CDP_OPEN_TIMEOUT')),10000);ws.addEventListener('open',()=>{clearTimeout(t);done();},{once:true});ws.addEventListener('error',()=>{clearTimeout(t);reject(Error('CDP_OPEN_ERROR'));},{once:true});});
    await Promise.all(['Runtime.enable','Page.enable','Log.enable','Network.enable'].map(m=>send(m)));
    await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false,screenOrientation:{type:'landscapePrimary',angle:0}});
    await send('Page.bringToFront');
    const meta=await send('Browser.getVersion');
    async function page(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description ?? 'PAGE_EVAL_EXCEPTION');return r.result?.value;}
    async function screenshot(path){const r=await send('Page.captureScreenshot',{format:'png'});const b=Buffer.from(r.data,'base64');assert.ok(b.length>8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));await writeFile(path,b,{flag:'wx'});}
    const key=(type,code)=>send('Input.dispatchKeyEvent',{type,code,key:code==='Space'?' ':code==='Escape'?'Escape':code.slice(3).toLowerCase()});
    async function click(id){const rect=await page(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e||e.hidden||e.disabled)return null;const r=e.getBoundingClientRect();return r.width&&r.height?[r.x+r.width/2,r.y+r.height/2]:null;})()`);if(!rect)throw Error('UI_BUTTON_UNAVAILABLE');const [x,y]=rect;await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
    return {send,page,screenshot,key,click,until,cleanup,browser:String(meta.product??'unknown').slice(0,80)};
  }catch(e){await cleanup();throw e;}
}
