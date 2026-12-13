// Same G1 decision policy for the beam isolation run and the selected build.
import { createStageSimulation } from '../src/game/stage-run.js';
import { g1StageRules, g2StageRules, g3StageRules } from '../data/stages.js';
import { approach } from './gameplay-controller.mjs';
import { createKeyboard } from '../src/input/pc.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [variant, profile='switch'] = process.argv.slice(2);
if (!['pierce','candidate','g3'].includes(variant) || !['forward','switch'].includes(profile)) throw Error('Invalid trial');
const rules = variant === 'pierce'
  ? { ...g1StageRules, balanceVersion:'probe-g1-plus-beam', frontBeamPierces:true }
  : variant === 'g3' ? g3StageRules : g2StageRules;
const dir = variant === 'g3' ? 'tests/evidence/gameplay-g3/'+profile
  : 'tests/evidence/gameplay-g2/'+variant+'-'+profile;
const sim = createStageSimulation(rules), choose = approach(profile,5,rules), kb = createKeyboard();
let held = new Set(), view = sim.snapshot(), maxBeam = 0, multiBeam = 0, road = null;
const roads = [], hits = [], bonuses = [], suppressed = [], damage = new Map();
for (let i=0; i<24000 && !view.combat.result; i++) {
  const keys = choose(view);
  for (const key of held) if (!keys.has(key)) kb.up(key);
  let bomb = false;
  for (const key of keys) if (!held.has(key)) bomb = kb.down(key)==='bomb'||bomb;
  held = keys;
  const old = view;
  sim.advance({...kb.snapshot(),bomb});
  view = sim.snapshot();
  if (old.tick === view.tick) continue;
  if (view.stage.phase === 'road' && road?.stage !== view.stage.stage) {
    road = { stage:view.stage.stage, kills:{}, events:[] };
    roads.push(road);
  }
  const count = view.events.filter(e=>e.type==='damage' && e.weapon==='F3').length;
  if (count>1) multiBeam++;
  maxBeam = Math.max(maxBeam,count);
  for (const e of view.events) {
    if (e.type==='cap-suppressed') suppressed.push(e);
    if (e.type==='hit') hits.push(view.tick);
    if (e.type==='bonus') bonuses.push([view.tick,e.kind,e.points]);
    if (e.type==='damage') {
      const d = damage.get(e.objectId) ?? { first:view.tick, contacts:0 };
      damage.set(e.objectId,{...d,contacts:d.contacts+1,weapon:e.weapon});
    }
    if (e.type==='kill' && view.stage.phase==='road') {
      const d = damage.get(e.objectId);
      const family = d.weapon[0];
      road.kills[family] = (road.kills[family]??0)+1;
      road.events.push([view.tick,old.enemies.find(a=>a.id===e.objectId)?.kind,d.weapon,d.contacts,view.tick-d.first]);
    }
  }
}
const report = { variant,profile,version:rules.balanceVersion,tick:view.tick,hash:view.hash,
  score:view.combat.score,reason:view.combat.result?.reason,hits,maxBeam,multiBeam,suppressed,bonuses,roads };
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/input.json.gz',gzipSync(JSON.stringify(sim.replay())),{flag:'wx'});
writeFileSync(dir+'/balance.json',JSON.stringify(report)+'\n',{flag:'wx'});
console.log({...report,bonuses:bonuses.length,roads:roads.map(r=>r.kills)});
