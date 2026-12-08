【進行同期／冒頭】
案件ID：GROOOOVY-WITCH-20261204
依頼ID：AGY-GW-07R3F-COMBAT-QA／限定統合（ユーザー承認）
同期版：v1.2.36
送信元→先：ChatGPT Chat → Private GitHub
対象Step：Step07R3F COMBAT-2 限定統合・残課題限定検証
Chat：独立監査採用、main fast-forward・読み戻し確認、残課題の論理tick検証
Antigravity：v1.2.34 RESULT済み。再実行しない
状態：限定統合完了、Step07全体PARTIAL
成果版：step07-fidelity-r3f-combat-2、step07-visual-1、step07-ui-1、SPEC v1.2
検証：旧main ff808ef33b066048d70a9e7a43e535ba078317e2 → 23c0941a1c9d0d577fb74a0d71ed1bcaa51986e0、候補69b273f8fe2c894eedef30755368ca039f5831ff、祖先関係・Private・旧証拠保全確認。追加論理検証は中央壁下側337tick／余白18px／無被弾練習クリア、全9武器発射／無被弾両面クリア。実ブラウザ・物理端末は未再検証
最先行AI：ChatGPT Chat（統合実行・追加実コード検証）
次担当・作業：ChatGPT Chat。未確認事項の根拠確認・必要な限定QA計画のみ。過去の実行依頼は終了済み、新規外部AI実行は未発行
同期判定：一致。製品基準は監査正本23c0941a、後続の進行同期は文書・証拠のみ

# COMBAT-2 限定技術統合・追加監査 v1.2.36

2026-12-09 JST。D031のユーザー承認に従う。原作完全再現／Step07全体完了は宣言しない。

## 統合と保全
- repository: diceK9750/groooovy-witch、Private。mainをff808ef33b066048d70a9e7a43e535ba078317e2から23c0941a1c9d0d577fb74a0d71ed1bcaa51986e0へ非force fast-forward、expected_sha指定。候補69b273f8fe2c894eedef30755368ca039f5831ffと後続の監査文書1件だけ。候補は旧mainの10コミット先、監査正本は11コミット先、behind 0。統合後にmainと監査正本の差分0を読み戻した。
- 旧mainとの差分56ファイル：追加39・変更17・削除0、既存tests/evidence配下の変更0。旧AGY/QA/COMBAT-1と監査refの変更なし。SPEC・既存素材の変更なし。workflowはworkflow_dispatchのみ、対象統合commitのpush起因実行0件。
- 既存[独立監査](STEP07R3F_COMBAT_QA_CHAT_AUDIT.md) v1.2.35と[RESULT](results/AGY-GW-07R3F-COMBAT-QA_RESULT.txt) v1.2.34を採用。既存72入力保全・90得点・15証拠照合、117条件8→0、1536細密対照を再利用。Windows195/195・Chrome/Edge26/26は実行者報告。既存検証の不要な再実行なし。
- README・AGENTS・DECISIONS・PROGRESSの旧「実行待ち」表現を現行ゲートに同期。後続コミットは文書・追加証拠のみ。過去のD030等を履歴として保全。

## 残課題限定の実コード試験
証拠：[`logical-route-and-weapon-probes.json`](../tests/evidence/step07r3f-post-integration/logical-route-and-weapon-probes.json)。GitHubの製品／戦略15モジュールを取得し隔離V8にES module相当の束縛・循環参照遅延・structuredClone相当処理を適用。60Hz論理tickを進める。ゲームコードや当たり判定・出現データを変更せず、既存AI戦略の入力だけを調整。通常速度ブラウザ実走、Windows native、物理端末ではない。

| 試行 | 結果 | 得点 | 被弾 | tick | eventCount | 終端hash |
|---|---|---:|---:|---:|---:|---|
| 第2面練習、下側誘導3370〜4159tick | practice-clear | 458912 | 1 | 6540 | 1506 | 602b37b3 |
| 第2面練習、下側誘導3500〜4159tick | practice-clear | 562052 | 0 | 6540 | 1489 | f1200416 |
| 本編、V1/V2を未発射の際だけ使用 | all-clear | 928854 | 0 | 14825 | 3158 | 3f36cabf |

下側誘導の初回は3432tickにレーザー被弾1（中央壁ではない）。開始を130tick遅らせた改善試行で無被弾。両試行の中央壁2-S2-18-wall水平重複3735〜4071tick、337tickすべて下側、上側0・帯内0・壁接触0・最小余白18px・通過中ボム／被弾無敵0。判定は箒半軸rx10/ry6。試行1も失敗部分を隠さず入力保存。改善試行は旧証拠で未実走だった下側ルートの論理的到達性を確認した。実ブラウザでは未実走のまま。

本編試行はF1/F2/F3/R1/R2/R3/V1/V2/V3全9武器の発射イベントを確認。V1 tick1 1回、V2 tick1277 1回、V3 15回。F1 26回/F2 362回/F3 300回/R1 54回/R2 19回/R3 84回。2面訪問・クリア、全クリア0被弾。実ブラウザでのV1/V2使用や主観的操作品質は別途未確認。9武器全遮弾の既存試験を再実行していない。

## 判定・残課題
- COMBAT-2限定技術統合：完了。原作再現性とStep07全体：PARTIAL。
- 中央壁下側と全9武器使用：製品ロジックでの試行は合格。通常速度ブラウザの実走・発射証拠は未確認。実機固有の入力・音質・操作感・人間検収は保留。
- 原作未確認19イベント、V3/距離/RATEの厳密な定数、武器弱体化対象、ボーナス式、ボス詳細、特殊壁遮蔽は確定しない。D024承認範囲を超える変更を勝手に行わない。
- 次担当はChatGPT Chat。今回の証拠を再利用し、残る根拠確認・限定QAのみ進める。新規Antigravity依頼・再実行・ユーザー手動添付はなし。物理端末の直接操作は今回未実施。Step08・外部公開・追加課金・ホストCI禁止。

【進行同期／末尾】
案件ID：GROOOOVY-WITCH-20261204
依頼ID：AGY-GW-07R3F-COMBAT-QA／限定統合（ユーザー承認）
同期版：v1.2.36
送信元→先：ChatGPT Chat → Private GitHub
対象Step：Step07R3F COMBAT-2 限定統合・残課題限定検証
Chat：独立監査採用、main fast-forward・読み戻し確認、残課題の論理tick検証
Antigravity：v1.2.34 RESULT済み。再実行しない
状態：限定統合完了、Step07全体PARTIAL
成果版：step07-fidelity-r3f-combat-2、step07-visual-1、step07-ui-1、SPEC v1.2
検証：旧main ff808ef33b066048d70a9e7a43e535ba078317e2 → 23c0941a1c9d0d577fb74a0d71ed1bcaa51986e0、候補69b273f8fe2c894eedef30755368ca039f5831ff、祖先関係・Private・旧証拠保全確認。追加論理検証は中央壁下側337tick／余白18px／無被弾練習クリア、全9武器発射／無被弾両面クリア。実ブラウザ・物理端末は未再検証
最先行AI：ChatGPT Chat（統合実行・追加実コード検証）
次担当・作業：ChatGPT Chat。未確認事項の根拠確認・必要な限定QA計画のみ。過去の実行依頼は終了済み、新規外部AI実行は未発行
同期判定：一致。製品基準は監査正本23c0941a、後続の進行同期は文書・証拠のみ
