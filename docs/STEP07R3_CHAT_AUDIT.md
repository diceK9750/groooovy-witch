# Step07R3 A〜C Chat独立監査・D/E改修判断
案件 GROOOOVY-WITCH-20261204／CODEX-GW-07R3／同期v1.2.25／2026-12-06 JST。D019/D020の範囲。人間検収保留。基準main 7a620d06e6eb4b0bb999c2b3d0e9a45b85f88dd6、Codex feature 5d9f3546196308318a459544628f1010c5860bf6、証拠初回251bc173b182d362649fbcd41974ff7ffbc44877。Private直接確認。比較 ahead2/behind0、追加15ファイルのみ、ゲーム/素材/SPEC/既存テスト変更0。A〜C証拠は保全し、Chat監査文書と次依頼を別handoffに登録。mainの実コードは未変更。旧検収2ref維持。原作実機/動画のChat側フレーム再計測はNOT_RUN。

## 証拠取得と監査
差分全15件をGitHubから直接取得（別紙を含む文書6、JSON6、CSV1、PNG2）。正確な一覧はcompare結果とRESULT。文書6件=ORIGINAL_EVIDENCE、NICO_OBSERVATIONS、STAGE_OBSERVATIONS、PLAY、REPRODUCTION_AUDIT、RESULT。JSON6件=current,ledger-probes,original-bonus,original-nico,play,regression。画像2点を実際に目視。原作メディアはGitHub未収録。原作映像のフレーム計測はCodex報告と登録済み自作数値に基づく。Chatのweb直接取得ではN01/N02の動画本体を開けなかった。フレーム観測と原作内部値の独立再測定ではない。
主要blob:
- RESULT aa994eed87d006b36ef4232aa620b3128b3cedab
- ledger.csv 93ae616ef8fa32187a658b9421537f45f3cb99ab
- current.json a81f68d10e4058d35299d279da3d7ec6e363aa9e
- ledger-probes.json 7cc0dca9724fb0ddc3cd8abb2a4bc72df261aff0
- original-nico.json 9fe6673bd1c207deb80d308aec5b09b976cd056f
- original-bonus.json b757e1ce93877ffb5fc8b48d304a83533d10df2d
- play.json 1123cc6c1d9e8d6c3c997ec35e9dd2a53f9ecd7a
- regression.json f514de72447e4b0502cdca66d4a10a04c6129ab7
- ORIGINAL_EVIDENCE 9d183947b1d0d85afbcd03136a0bf3ea71e17f7c
- NICO_OBSERVATIONS f9ac58cf82ca021e57cc961c97b6a4e3b7d218e6
- STAGE_OBSERVATIONS 50f47b563cbe712c58a738f5570926932c0528c8
- play-stage1-boss.png bcfcb1f6c751f19f58b34e52701f7f97494b5762
- play-stage2-boss.png 351b44893441839f3576c87d78dc6712099bb28d
CSVを独自パーサで検査: 117連番/重複0、全12列、SPEC本文相違0。分類 21承認済み変更/37対象外/42暫定等/14不足候補/3記載条件内再現。14=019,022,026,028,035,036,037,039,045,046,047,052,062,113。複合行089は16:9が明示承認、原作矩形・画面占有は未確定なので行分類は維持、今後サブ項目で分離。035/037は表示差を支持するが実加点式未確定。3件を全体の再現率に換算しない。21件の中の独自素材・操作・UIの承認は保全。原作内部値・主観未検証のまま。
同期: ID/版/基準/範囲/状態/次担当の意味は一致。RESULT末尾が短縮形で冒頭と全フィールド完全一致せず、形式監査は不合格（次RESULTで両欄完全一致に是正）。元RESULTは改変しない。Windows控え、ローカル入力列は直接取得不能。

## 独立試験と再計算
GitHubから基準SHAの実コード(data/combat.js, engine.js, stages.js, src/game/combat-rules.js, combat.js, weapons.js, combat-collision.js, player.js, core/collision.js, determinism.js, data/combat-fixtures.js)を直接読み取り。隔離V8でES module import/exportを接続し、structuredCloneが無い環境には独自再帰cloneを注入。最初の試行はstructuredClone不足で停止、修正後の試験結果を採用。Windows/PS実行・state hash全件再実行とは別。
- 実reducer/スケジュール12/12: 弱体化OFF 99,999/100,000/100,001、進出4境界、60tickのRATE保持/解放2、被弾後tick481のnoDamage300、73+108（178敵+O01×3）、最初の6体y246,346,446,146,246,346・道中9000tick。
- createCombat実コード3/3: R3単一斉射で35tick後HP92/100、tick8に6+2damage。V3のx536の通常弾はtick1消去、x580はtick10も静止。F3保持158tick・tick1ボムでfire151,157のみ、ENE200→100。Codex個別観測と一致。原作再現試験のPASSではなく現行差異の再現。
- N01 25点の219/(586*0.8008)=0.466683幅/s、960換算448.02px/s、現行135/960との差3.3186倍。N01のボス初出/t0差92.05〜92.30秒、N02 92.20〜92.55秒。第2面N02の表示区間83.6〜83.9秒（境界定義で変動）、V05約84〜85秒。映像内部フレーム/入力/速度/編集は独立未確認。結晶様物の232/(466*2.1)=0.2371幅/s。種の同定は未確定。
- 原作ボーナス27点を照合。NOMISS4750表示の得点差5250、NOMISS5250表示の得点差12794、ENERGY MAX1050表示時の段差4700等、NO DAMAGE945表示と992185→993130の差945。最後の例は記録上分離できるが全一般式は不明。945固定への変更禁止。
- REG: Node124/124/失敗0/skip0、固定15内包、現行11・旧9一致の報告。Chrome/Edgeの11hash・state数の全項目とNode報告hashを独立照合、合計184989/ブラウザ。PLAY本編6/6（1,037,541〜1,364,477）、練習3/3、全9武器発射、9走の終端と保存・ボム抑制対照を記録から確認。新規入力完全列や一時試験スクリプトはWindows隔離先のみのためChatは全走の独立再現不可。次回はAI生成の非個人入力列と実行可能な最小試験を安全な容量で正本へ（利用者の記録は禁止）。同時実行stall9〜10回は性能評価の合格に使わない。両ボスPNG目視は現行素材・HUD・本編状況の確認に限定。
- 原作A01本文、A03 PS節の検索本文、A06の速攻投稿の検索本文をChatが直接再確認。A01は3系統、通常弾の距離依存/4刻み上限、V3吸引、高得点弱体化、1面評価境界、ボム中に攻撃しない戦術を支持。A03はPS後方Lv3の貫通、別作品の16本等は不採用。A06はボム中V3/R3の使用報告。V01の前方弾新生はCodex観測に依拠。原作公式内部値・書籍未確認。

## D/E判定
A〜Cの証拠・許可範囲・計数・現行差異の独立試験は適合。全体PARTIAL。同期形式不備、入力完全列欠如、原作観測の独立再測定なし、各重要内部値未確定。A〜Cを原作再現合格とはしない。
D1の実装候補: (1) R3の後方槍が異なる複数敵を貫通（資料支持の質的差を先に解消。現行の威力/発射周期/2本/前方補助・対象別斉射cap・他武器・既存障害物の扱いは原作追加根拠がない限り維持。重複命中/無限得点禁止）、(2) ボム中の通常発射を可能にする（A01/A06とV01 Codex観測、3系統の併用に根拠。入力edge、共通CD、ENE、無敵、凍結、ボム連発防止維持。低Lvの正確な併用境界は追加確認、独自仮定で原作完全一致としない）。両者は質的根拠に基づく候補版の修正可。個別の重要不明値（多段/本数/貫通上限、ボム中断/弱体化全系統範囲等）を勝手に確定しない。改修結果はfeatureで検証・報告しChat監査まで統合禁止。
D2追加観測: 両面全出現表・編隊・狭路と移動障害を最優先。第1横列は追加映像で同種・連続速度・時刻・初出深度を確認できた局面から修正可、全52波の一律圧縮禁止。V3吸引、弱体化、距離弾速/RATE弾上限、得点式、ボス・結晶・評価閾値を別単位で追跡。明確な根拠が取れた差のみ最小修正。不明重要事項は該当改修停止、他工程継続。原作の第1面評価を本編総合称号に無条件転用しない。現行の固定90秒・予兆/出現延期等を原作未確認のまま削除しない。仮値の変更は根拠と誤差、反証を登録。重要な未確定事項の決定・新素材生成はユーザー承認前に不可。現時点でNo.01〜06の再質問や人間検収は不要、追加観測をAIで継続。
旧バージョンは保存/リプレイ/スコア隔離、新バランス版、旧証拠保全。全自動回帰・新テスト、通常速度AI比較、次Chat独立監査。追加課金/CI起動/Step08/公開禁止。
