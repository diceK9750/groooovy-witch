import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as stages from '../data/stages.js';
import {engine} from '../data/engine.js';
import {createStageReplay,createPracticeReplay} from '../src/game/stage-run.js';
import {createCombat} from '../src/game/combat.js';
import {createKeyboard,createGamepad,resolveInput,analog} from '../src/input/pc.js';
import {createTouch} from '../src/input/touch.js';
import {balanceVersion} from '../src/storage/saves.js';

const {stageRules,g3StageRules,g4StageRules}=stages;
const game=(spawns=[])=>createCombat({id:'motion',maxTicks:300,spawns},137,stageRules);
const right={motion:{x:1,y:0}};

test('G4 inherits all G3 combat data except version and speed, including campaign and practice',()=>{
  assert.equal(engine.time.hz,60);
  assert.equal(engine.movement.maxSpeed,220);
  assert.equal(g4StageRules.balanceVersion,'step07-r4-r1-gameplay-4');
  assert.equal(balanceVersion,'step07-r4-r1-gameplay-5');
  assert.deepEqual(g4StageRules,{...g3StageRules,balanceVersion:g4StageRules.balanceVersion,playerSpeed:300});
  assert.deepEqual(stageRules,{...g4StageRules,balanceVersion,alignHorizontalLanes:true,characterCalls:true});
  const all=Object.entries(stages).filter(([k])=>/stageRules$/i.test(k));
  assert.equal(all.length,11);
  for(const [,rules] of all) {
    const id=rules.balanceVersion;
    const step=[g4StageRules.balanceVersion,balanceVersion].includes(id)?5:3754/1024;
    for(const sim of [createStageReplay(id),createPracticeReplay(1,id),createPracticeReplay(2,id)]){
      const x=sim.snapshot().position.x;
      sim.advance(right);
      assert.equal(sim.snapshot().balanceVersion,id);
      assert.equal(sim.snapshot().position.x-x,step,id);
    }
  }
});

test('G4 keyboard, D-pad, stick, virtual pad and touch follow use the same step',()=>{
  const kb=createKeyboard(),pad=createGamepad(),touch=createTouch();
  const device={mapping:'standard',index:0,id:'test',buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};
  const poll=()=>resolveInput(kb.snapshot(),pad.poll([device]),{},'pc',false);
  const layout={view:{left:0,top:0,width:960,height:540},field:{left:0,top:56,right:960,bottom:540},
    pause:{left:905,top:0,right:960,bottom:54},attacks:[],bomb:{x:820,y:420,radius:30},pad:{x:60,y:460,radius:48}};
  function step(input,dx=5){
    const sim=game();sim.advance(input);
    assert.deepEqual(sim.snapshot().position,{x:144+dx,y:270});
  }
  poll();kb.down('KeyD');step(poll());kb.clear();
  device.buttons[15].pressed=true;step(poll());device.buttons[15].pressed=false;
  device.axes[0]=1;step(poll());
  device.axes[0]=.385;step(poll(),1.25);step({motion:analog(.17,0)},0);
  const finger=()=>resolveInput(null,null,touch.snapshot(layout),'touch',false);
  touch.start(1,{x:100,y:460},layout);step(finger());touch.end(1);
  touch.start(2,{x:202,y:294},layout);step(finger());
  const sim=game();
  for(let i=0;i<13;i++)sim.advance(finger());
  assert.deepEqual(sim.snapshot().position,{x:202,y:270});
  touch.move(2,{x:2000,y:-75},layout);
  for(let i=0;i<160;i++)sim.advance(finger());
  assert.deepEqual(sim.snapshot().position,{x:924,y:104});
});

test('G4 limits diagonal travel, clamps to both edges, and catches a crossing between ticks',()=>{
  const sim=game();
  for (const sign of [1,-1]){
    for(let i=0;i<90;i++){
      const p=sim.snapshot().position;
      sim.advance({motion:{x:sign,y:sign}});
      const q=sim.snapshot().position;
      const distance=Math.hypot(q.x-p.x,q.y-p.y);
      assert.ok(distance<=5);
      if(!i)assert.ok(distance>4.998);
    }
  }
  for(let i=0;i<100;i++)sim.advance({motion:{x:-1,y:-1}});
  assert.deepEqual(sim.snapshot().position,{x:36,y:104});
  const cross=game([{tick:1,type:'hostile',kind:'normal',x:165,y:270,vx:-2700}]);
  cross.advance(right);
  assert.equal(cross.snapshot().combat.hits,1);
});
