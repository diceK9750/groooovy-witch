# Step07R3F 残課題限定ブラウザQA計画 v1.2.37
2026-12-09 JST。製品base main 671a34d972d14ea8893252c8caaf5fcb6a4fba56、v1.2.36の製品・試験証拠を採用。ChatはPrivate GitHubから15モジュールを取得した隔離V8で、統合入力戦略の実コード論理対照のみ追加。通常速度実UI・Windows nativeの試験ではない。
## 事前対照（全3条件）
既存plan、Stage2 road phaseTick 3500〜4159 の target (220,407)・前方攻撃・ボムなし。V1/V2優先。target試行は各tickで未発射を確認、keys試行はkeyboardPlanから入力を生成し2/3tickごと更新・bomb立上りを使用・V1/V2レベルに達してから30tick優先。
| 方式 | 結果 | 得点 | 被弾 | tick/hash | 下側/重複 | 余白 | 武器 |
|---|---|---:|---:|---|---|---:|---|
| target rx6 poll1 | all-clear | 941334 | 0 | 14825/23d0ecf7 | 337/337 | 18px | 9 |
| keys rx6 poll2 | stage-one-clear | 173530 | 1 | 8061/65152208 | 0/0 | 未到達 | 6 |
| keys rx8 poll3 | all-clear | 758434 | 3（第1面2） | 13501/c6ac193d | 338/338 | 14.048828125px | 9 |
成立2走で壁被弾・帯内・ボム/被弾無敵重複0。keys rx8の被弾は第1面2997/4830tick、第2面1133phaseTick、中央壁以外。rx6の失敗は第1面得点不足、反応間隔が違うと結果が変わるため実UI成功を保証しない。上記は計画用の今回実測集計、全入力原本は隔離実行終了により保持していない。保存済みv1.2.36の3試行は原本を保全して再利用。再走は不要。
## 根拠・実行の分離
2026-12-09、既存攻略資料 https://www.mj-phantasian.net/top/ps/groovy.html と https://w.atwiki.jp/talesofdic/pages/11909.html を対象検索で再確認。弱体化の存在（単一二次資料支持）、ボーナスの種類、進出条件の定性根拠は既存。新しい独立実測・厳密適用範囲・定数を発見できず。原作値/19イベントは変更しない。既存の物理端末未確認・主観検収保留を維持。
## 実行
[正式依頼](requests/AGY-GW-07R3F-RESIDUAL-BROWSER_REQUEST.txt)を優先。初回統合1走と必要な未達限定補完のみ。Chrome/Edge全面回帰を繰り返さない。実ブラウザが利用できないChatからは既存WindowsのAntigravity CLIを直接起動するユーザー経由の単一CMDで実施する。Grok Bot/AI Relayなし。新規依頼の結果のみfeature/step-07r3f-residual-browser-v1.2.37で回収。mainの製品は変更しない。
