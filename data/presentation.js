import { g8StageRules, flightStageRules, masterpieceStageRules, stageRules } from './stages.js';

// Presentation-only candidate. Frame dimensions include atlas transparency.
// Reference: user-supplied PS and Cross Edition screenshots. The visible
// character occupies roughly 7–9% of screen width; ordinary enemy sizes vary.
// These are art-direction values, not measured PS actor hitboxes or exact sizes.
export const protagonistName = 'ルーチェ';
export const playerFrame = Object.freeze([100,89]);
export const enemyFrames = Object.freeze({
  E01:54,E02:58,E03:62,E04:134,E05:124,E06:68,E07:48,
  E08:96,E09:110,E10:128,E11:100,E12:144,E13:86,E14:80,E15:76,
});
export function referencePresentation(view) {
  return Boolean(view.tutorial) || view.balanceVersion === g8StageRules.balanceVersion ||
    view.balanceVersion === masterpieceStageRules.balanceVersion || view.balanceVersion === flightStageRules.balanceVersion || view.balanceVersion === stageRules.balanceVersion;
}
export function enemyFrame(actor, enhanced) {
  // Rectangular bosses and obstacles retain their existing sprite dimensions.
  if (actor.width || actor.boss || actor.type==='obstacle') return undefined;
  const size = enhanced && enemyFrames[actor.kind] || Math.round(actor.radius*2.8);
  return [size,size];
}
export function eventActor(event,view,previous) {
  const before = previous?.enemies?.find(actor=>actor.id===event.objectId);
  const after = view.enemies?.find(actor=>actor.id===event.objectId);
  if (before || after) return after || before;
  // A newly spawned road enemy can be destroyed in the same simulation tick.
  // The stage-spawn event records its exact initial position without changing
  // combat events, replay hashes or scoring.
  const spawn = view.events?.find(e=>e.type==='stage-spawn'&&e.objectId===event.objectId);
  if (spawn && enemyFrames[spawn.kind]) {
    return {id:spawn.objectId,kind:spawn.kind,x:spawn.x,y:spawn.y,radius:12};
  }
  return undefined;
}
