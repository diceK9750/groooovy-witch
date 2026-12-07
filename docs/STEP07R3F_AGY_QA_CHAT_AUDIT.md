# AGY-GW-07R3F-QA Chat独立監査・限定採用判断
案件 GROOOOVY-WITCH-20261204／監査同期 v1.2.33／2026-12-08 JST。D024/D026/D027/D028範囲。QA補完ゲート合格・限定技術成果のmain統合可。原作再現性とStep07全体はPARTIAL。ユーザー検収保留、Step08/外部公開/配布/追加課金/ホストCI/Grok Bot/重複実行/添付要求禁止。

## 1. 取得・同期・保全
main基準 fe9c66b924d365993b781b698fb42219b69ab869、QA候補 9a5d8154753557a05481a4dbebb044b8c575719e、元AGY候補 c3d0a3bd68e2c3f385d54c63c941bacfd5e566b4、元CODE_SHA 2aa538c515d07a34c4664030a13cb29f4e9a4c11、Chat監査 845769ca8a09f512d70eb70783fe2567abc813d6、追加試験 8c8cdbb26534e81206710bea10345fe8139da906。
QAのMERGE_HEAD c29640816891874db98304f8d286b05c41cb05b6、EVIDENCE_SHA 2a1d8cbecfb93fda5f47892a8f83475ccf70d095。QA候補は最新mainからahead14/behind0（58ファイル、製品10ファイル）、元CODE_SHAから製品差分0、元AGY証拠・旧証拠・SPEC・素材変更なし。main/元AGY/QA/Chat監査/基盤/Codex結果/R3E/R3D/A-C/R2/R1の11固定refを照合。Private確認。承認・依頼文書を最新mainから保全。QA RESULT blob cd5c95325dbac502bf652989b25ebc923e5b92cf、補遺 blob 6dbb6caa655552aee14cec9ef563943cf95c3da2。依頼 v1.2.32、D028、冒頭末尾同期完全一致。MERGE/EVIDENCE/RESULTのpush Actions 0件確認。Windows実機環境、費用、ローカル保存・権限維持はAntigravity報告（Chat直接確認不能）。
新規QA証拠9件（8ファイル＋manifest）、補遺とRESULT全取得。マニフェスト列挙8件の実バイトSHA256とサイズ8/8独立一致。新練習クリアPNG目視、記録対象外表示、得点588964、被弾0、R3F版一致。元AGYの11証拠は前回独立SHA256 11/11と、今回のGit比較による非変更およびAntigravity再照合で再利用。マニフェスト自身の独立期待SHAなし。

## 2. 根拠追跡性・正誤表
新trace CSV/JSONの79行・全列を実イベントcatalogと照合、ID/時刻/種/数/分類/旧参照一致。旧SPEC対応117行の先頭9列を完全照合。第1/第2面45/34イベント、予定actor164/90（壁4/6含む）。旧観測CSVから実在する参照行、録画ID、動画開始/終了秒、相対開始/終了秒を延べ176件抽出し176/176一致、参照測定JSON11/11を取得しparse確認。60イベントが実在観測行へ参照、19はNONE明示。内訳 direct 11/approx 12/window-provisional 37/unconfirmed-provisional-only 19。これは原作一致率ではない。原作動画の独立フレーム再測定なし、19件の根拠が新たに確認されたという意味でもない。
補遺の壁枚数4/6、中央壁ID 2-S2-18-wall、第1面初E03 680t、S2開幕36t、展開方向、壁X重複条件の正誤表は前回独立確認と一致。元文書は保全。原作未確認の武器内部値、ボーナス/弱体化、ボス、敵編隊・取得物は暫定と明示。

## 3. 回帰・独立再生
製品コード不変を比較し前回独立55入力（固定44、旧実走/短走/未進出9、新本編2）を再利用。今回GitHubから14実モジュールを取得、隔離V8のES module相当接続・循環import遅延参照、structuredClone shim、独立gzip CRC/ISIZE展開で補完された新規2入力と既存本編2入力を再生。累積distinct57/57、今回4/4。全入力消費、score/tick/hash/hits/life/maxRate/kills/bombs/eventCount/reason一致、発射回数・各壁X重複の上下/帯内/ボム/無防備の集計も一致。
Practice2=6637tick/588964点/0被弾/1437events/53a2d701/practice-clear。3被弾試験=6714tick/202085点/3被弾/1686events/38ca80bf/stage-one-clear。入力斜めを未正規化±1に置換して独立対照再生、1923tick差（初121）、全6714tickのposition/combat/events/enemies/hostile/shots/itemsの相違0、未正規化終端fef0b64fを再現。従来のhash仕様を変更しない。記録非破壊と3ランタイム一致はAntigravityの実ブラウザ報告。
中央壁X重複（rx10/ry6）Chrome385、Edge370、Practice2 383tick、全上側、帯内0。最小上余白31.027/30.145/33.193px。第1面Chrome帯内94tickは全ボム中。全壁集計は各壁×tick合算であり、複数壁同時重複を単一tickと数える値とは異なる。発射武器の数は本編7種（V1/V2未使用）を再確認。Windows native npm184/184（追加9含む）、個別9/9、品質117/27/76、4版再生の報告を取得。追加遮弾の対照結果は前回Chat9/9に一致（壁なし9武器正のダメージ、移動壁あり0）。V3特殊パルス18・ボム70・敵通常弾の壁越し被弾1は別挙動で原作未確認、通常弾遮蔽と混同しない。QAでは製品不変のため既存24ブラウザ・通常2走は再利用。ChatはWindows native184試験全件/ブラウザ24群の直接再実行をしていない。

## 4. 採用判断・残課題
D028の限定QA指摘は解消。原作未確認の19イベントと内部パラメータ、物理端末・主観・人の検収は未確認でありStep07全体PARTIAL。これを原作完全再現と称さず、D024承認内の観測拘束付き暫定候補として戦闘step07-fidelity-r3f-1をmainに限定技術採用可（既存3版/素材/記録/証拠保護）。QA結果refは固定。元mainの履歴を保全するfast-forward、forceなし、承認文書のみ追加後に照合する。
残差を無意味に再調査しない。A01（https://www.mj-phantasian.net/top/ps/groovy.html、2026-12-08再取得）はV3の通常弾引寄せ、発射地点から遠いほど速くなる通常弾、RATE4刻みで通常弾同時上限増を記載。旧D/R3Fの実コードはV3近接消去のみ・通常弾発射固定140px/s・rateScaling/distanceScaling=false、全敵弾の技術cap256のみで定性的差が残る。A04はPS版の消弾の補助資料、正確な係数/上限は未測定。D024第3項に従い、既存資料に根拠のある定性的差だけを、合成対照の単独試験→実用候補化→全回帰・実プレイの限定追加工程にする。原作内部値を捏造せず、重要未確定の対象/適用範囲は事前確認。最高Lv弱体化の適用対象、ボーナス実加算、未観測19イベントの再配置等は根拠なしに変更しない。既存旧4版を保全。進出条件を緩和しない。次工程もStep07のみ。ユーザー検収はAI監査後。
