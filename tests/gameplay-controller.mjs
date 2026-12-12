// Compare attack selection with the same movement and bomb policy.
// React to visible vertical approaches only. No edits to the simulation.
import {createStrategy,keyboardPlan} from './stage-strategies.js';

export function approach(kind='switch', reaction=5,rules) {
  const choose=createStrategy('plan',reaction,rules);
  let next=0, intent={};
  return v=>{
    const decision=choose(v);
    if(v.stage.phase!=='road')return keyboardPlan(v,decision);
    const {position:p,combat:c}=v;
    if(v.tick>=next){
      next=v.tick+reaction;
      intent={};
      const inbound=v.enemies.filter(e=>e.hp>0&&!e.indestructible&&e.kind==='E01'&&
        (e.direction==='T'||e.direction==='B')&&
        (e.direction==='T'?e.y<p.y+5:e.y>p.y-5));
      const column=inbound[0]??v.stage.warnings.find(w=>w.kind==='E01'&&(w.direction==='T'||w.direction==='B'));
      const near=v.enemies.filter(e=>!e.indestructible&&e.hp>0);
      const rear=near.some(e=>e.x<p.x-18&&Math.abs(e.y-p.y)<e.radius+11);
      const stars=near.some(e=>Math.abs(e.x-p.x)<e.radius+16&&Math.abs(e.y-p.y)>36);
      if(column&&!v.items.some(i=>Math.hypot(p.x-i.x,p.y-i.y)<96)){
        const target={x:column.x-(c.levels.V===1?68:0),y:294};
        const safe=!v.hostile.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<130);
        if(safe)intent.target=target;
        if(Math.abs(p.x-target.x)<48)intent.attack=2;
      }else if(stars&&c.levels.V>1)intent.attack=2;
      else if(rear)intent.attack=4;
    }
    const request={...decision,...intent};
    if(!request.attack&&v.enemies.some(e=>!e.indestructible&&e.x>p.x))request.attack=1;
    if(kind==='forward'&&request.attack)request.attack=1;
    return keyboardPlan(v,request);
  };
}
