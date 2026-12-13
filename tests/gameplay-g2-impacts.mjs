// Isolate durability from aim time and drops. One stationary target per run.
// V1 uses its 65-degree line. Others use the primary axis at the same distance.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createCombat} from '../src/game/combat.js';
import {enemies,g1StageRules,g2StageRules as stageRules,g3StageRules as g3} from '../data/stages.js';

function measure(kind,weapon,rules) {
  const d=120, a={F:0,R:180,V:weapon==='V1'?-65:-90}[weapon[0]]*Math.PI/180;
  const target=enemies[kind], hp=rules.roadHP?.[kind]??target.hp;
  const spawn={type:'enemy',tick:1,kind,radius:target.diameter/2,hp,
    x:480+d*Math.cos(a),y:270+d*Math.sin(a)};
  const initial={position:{x:480,y:270},levels:{[weapon[0]]:Number(weapon[1])}};
  const sim=createCombat({id:'aim',spawns:[spawn],initial,maxTicks:450},73,rules);
  const hits=[];
  for(let i=0;i<450;i++){
    sim.advance({attack:{F:1,R:4,V:2}[weapon[0]]});
    const v=sim.snapshot();
    for(const e of v.events)if(e.type==='damage')hits.push(e);
    if(v.combat.kills){
      const volleys=Object.values(Object.groupBy(hits,h=>h.volleyId));
      for(const volley of volleys)assert.ok(volley.reduce((s,h)=>s+h.damage,0)<=rules.weapons[weapon].cap);
      return {hp,contacts:hits.length,volleys:volleys.length,first:hits[0].tick,kill:v.tick,elapsed:v.tick-hits[0].tick};
    }
  }
  throw Error(kind+' '+weapon);
}
if (process.argv[2]==='--g3') {
  const stored=JSON.parse(readFileSync('tests/evidence/gameplay-g2/impacts.json')).rows;
  const rows=[];
  for(const kind of Object.keys(g3.roadHP).sort()) {
    for(const weapon of Object.keys(g3.weapons)) {
      const archived=stored.find(x=>x.kind===kind && x.weapon===weapon);
      // E11 wasn't in the old matrix. Reuse E07 unchanged on both sides.
      const G2=archived?.G2 ?? measure(kind,weapon,stageRules);
      const G3=g3.roadHP[kind]===G2.hp ? G2 : measure(kind,weapon,g3);
      assert.ok(G3.contacts<=G2.contacts && G3.elapsed<=G2.elapsed);
      rows.push({kind,weapon,G2,G3,prior:!!archived,changed:G2!==G3});
    }
  }
  const tally={
    reused:rows.filter(r=>r.prior).length,
    changed:rows.filter(r=>r.changed).length,
    fewer:rows.filter(r=>r.G3.contacts<r.G2.contacts).length,
    faster:rows.filter(r=>r.G3.elapsed<r.G2.elapsed).length,
  };
  console.log(tally);
  writeFileSync('tests/evidence/gameplay-g3/impacts.json',JSON.stringify({distance:120,hz:60,tally,rows},null,2)+'\n',{flag:'wx'});
  process.exit(0);
}
const rows=[];
for(const kind of Object.keys(stageRules.roadHP).sort()) {
  for(const weapon of Object.keys(stageRules.weapons)) {
    const G1=measure(kind,weapon,g1StageRules),G2=measure(kind,weapon,stageRules);
    assert.ok(G2.elapsed<=G1.elapsed);
    rows.push({kind,weapon,G1,G2});
  }
}
const count=rows.filter(x=>x.G2.elapsed<x.G1.elapsed).length;
console.log(rows.length,count);
for(const {kind,weapon,G1:a,G2:b} of rows.filter(x=>['E01','E05','E10'].includes(x.kind)))
  console.log(kind,weapon,a.contacts,a.elapsed,'->',b.contacts,b.elapsed);
writeFileSync('tests/evidence/gameplay-g2/impacts.json',JSON.stringify({ticksPerSecond:60,distance:120,
  from:'first damaging hit',to:'kill',shorter:count,rows},null,2)+'\n',{flag:'wx'});
