# COMBAT-1 V3追加被弾の独立反証と修正試作
対象結果 606b370066b45904aa02cc47a9b74e49a8396ca1、CODE_SHA eb3a6ad9d3855ec6e518be389ae8ef8fd6a1bb30、赤試験 83a91c3b362b5aff65435688a2adbc2902edc17e。
製品変更なし。以下は隔離V8内でだけ評価した汎用弾道処理の試作。原作内部実装ではない。main未統合。試作を正式採用するには移動自機・連続パルス・寿命境界・全回帰・実プレイの検証を要する。

## 反証
自機中心(200,270)、Lv3上下、RATE32、単発発射tick1、通常弾vx=-140,vy=0。x=195,210,230,250,270,290,310,330,350、y=190,210,230,240,250,260,270,280,290,300,310,330,350。120tickの固定比較117組。COMBAT-1の吸引後に効果が終了し、消去されていない弾が変化済み速度・方向で自機へ当たる。旧R3F-1より追加被弾8、予防6、同数103。新旧とも攻撃はtick1のみ。単発の合成条件の件数であり、ゲーム全体の確率ではない。
例 x350,y240、旧0被弾、新tick30被弾1・消去なし。tick10の弾(309.724064,248.653455), vx=-309.189847,vy=89.344776。tick11で重力波終了済みなのに同速度のまま進行する。現行の後方ガードだけでは防げない。
最初の40tick比較は12件の増加だったが、遅い旧弾が後から当たる可能性を除外するため120tickへ延長し、確実な8件を採用した。

## 修正試作（製品コードへ未適用）
残りの有効tickで消去コアへ到達することを弾の予測軌道で確認できる場合だけ引力を適用。既存の瞬間消去、半径・速度・周期・持続・特殊弾除外を保全。V3が実際に引き寄せられる範囲と消去に到達しない境界を区別し、残留加速を防ぐ候補。
src/game/combat.js 内の normalShotCap の前に次の関数を置く試作：
```js
function gravityCaptureWithin(shot, effect, cfg, tick) {
  let x = shot.x, y = shot.y, vx = shot.vx, vy = shot.vy;
  for (let n = tick; n + 1 < effect.until; n++) {
    const dx = effect.x - x, dy = effect.y - y, d = Math.hypot(dx, dy);
    if (d > 0 && d <= cfg.pullRadius && x >= effect.x - cfg.eraseRadius) {
      const strength = cfg.minPullFactor + (1 - cfg.minPullFactor) * (1 - d / cfg.pullRadius);
      const blend = Math.min(1, cfg.pullRate * strength / hz);
      vx += (dx / d * cfg.pullSpeed - vx) * blend;
      vy += (dy / d * cfg.pullSpeed - vy) * blend;
    }
    const nextX = x + vx / hz, nextY = y + vy / hz;
    if (circleTime(rel({ x, y }, effect), rel({ x: nextX, y: nextY }, effect), shot.radius + cfg.eraseRadius) !== Infinity) return true;
    x = nextX; y = nextY;
  }
  return false;
}
```
引力適用条件に `&& gravityCaptureWithin(shot, effect, rules.v3Attraction, tick)` を付ける。これは試作の差分であり、新版のみの適用フラグとbalanceVersion・旧版保持が必要。
## 独立試験結果
- 117組/120tick：追加被弾0、予防6、同数111。
- 外縁単発(270,200)：消去tick9、被弾0を維持。
- 16発外縁弾幕（連射120tick、RATE32）：R3F-1=7消去、COMBAT-1=16、試作=13、各被弾0。旧より改善、現候補の過剰な吸引は縮小。
- 単発パルスの効果期間：tick1〜10に入ったコア弾はそのtickで消去、tick11/12は消去なし。
- GitHubから読み戻した赤試験そのもの：COMBAT-1で1/2合格（追加被弾8件で不合格）、試作で2/2合格。
- 実機native/ブラウザ・全保存入力の試作再生・移動中の自機との交差・寿命切れ・連続波・複数波の干渉・性能は未検証。一般的に追加被弾ゼロを保証しない。現行試験はV8、structuredClone/ES import/Node assertの必要最小限のアダプタで実行。

## 次工程
正式依頼に従い、修正候補を別戦闘版で検証し、COMBAT-1を含む旧5版72入力を保持。安全性と原作の定性的吸引を両立し、重要な未確認仕様を勝手に確定しない。
