# GROOOOVY WITCH!!!　天空庭園から星晶魔城へ

[旧版からの変化を音付きで見る · 28秒](../../tests/evidence/creative/comparison.mp4)　｜　[9魔法とボムの入力再生](../../tests/evidence/creative/replay-xHWHVH/cast.webm)　｜　[4曲を聴き比べる](../../tests/evidence/creative/audition.wav)

![リュミナのタイトル画面](../../tests/evidence/creative/campaign-960/title.png)

## 同じ場面で見比べる

Chrome 159、DPR 1。上が旧版、下が今回。無入力1,889tick、双方の状態ハッシュ 73350e75。左右はそれぞれ960×540と844×390のブラウザ表示。実スマホの結果は含まない。

|960×540|844×390|
|---|---|
|![旧960](../../tests/evidence/step07r4-gpt63-overhaul/04/scene-960.png)|![旧844](../../tests/evidence/step07r4-gpt63-overhaul/04/scene-844.png)|
|![新960](../../tests/evidence/creative/paired/scene-960.png)|![新844](../../tests/evidence/creative/paired/scene-844.png)|

|天空庭園|星晶魔城|
|---|---|
|![庭園](../../tests/evidence/creative/campaign-960/mid-1.png)|![魔城](../../tests/evidence/creative/campaign-960/mid-2.png)|
|![第1面のボス](../../tests/evidence/creative/campaign-960/1-boss.png)|![第2面のボス](../../tests/evidence/creative/campaign-960/2-boss.png)|

[旧タイトル](../../tests/evidence/creative/before-960/title.png) ・ [小画面タイトル](../../tests/evidence/creative/final-844/title.png) ・ [ボム](../../tests/evidence/creative/campaign-960/bomb-1.png) ・ [全クリア結果](../../tests/evidence/creative/trials-2IkbCm/plan/result.png) ・ [小画面の結果](../../tests/evidence/creative/media-U8PYwP/result-844.png)

## 攻め方で変わったもの

実時間のChromeにキーボード入力を送った4本。前方固定は移動なしの対照。各入力は自動で、初心者・熟練者本人を測ったものではない。ゲーム開始からの経過を記載。断続的な撃破や異なる経路による差があるので、提示の追加と得点の因果関係は断定しない。

|方針|秒|得点|被弾|通常撃破|ボム|結果|
|---|---:|---:|---:|---:|---:|---|
|[前方固定](../../tests/evidence/creative/trials-2IkbCm/front/analysis.json)|37.5|3,130|4|6|0|第1面まで|
|[反応型](../../tests/evidence/creative/trials-2IkbCm/react/analysis.json)|133.9|232,791|4|51|3|第2面序盤まで|
|[計画型](../../tests/evidence/creative/trials-2IkbCm/plan/analysis.json)|223.6|752,815|2|49|3|全クリア|
|[全系統使用](../../tests/evidence/creative/campaign-960/analysis.json)|223.2|1,029,609|0|70|2|全クリア|

最初の三方向は1・13・23tickで使われ、705tickでF2、1,270でV2、2,746でF3、3,363でV3、4,094でR2、6,854でR3。最終的にF3が729/970発。前方偏重は残る。1面ボス突入時195,749点から撃破時323,749点へ。ボムは4,709と11,796tick。第2面の10,079〜10,721tickは10.7秒間撃破なし。この間もRATE取得と合計700点のENE・ノーミス加点があり、[壁の回避](../../tests/evidence/creative/campaign-960/wall.webm) が続く。反応型は第2面で7,755・7,847tick、計画型は6,999・7,092tickに連続被弾した。再挑戦のしやすさ、壁の長さ、無敵終了直後の余裕に評価の余地を残す。出現表と難度は変えていない。

## 証拠の使い分け

- 実録は [旧版](../../tests/evidence/creative/before-960/) と [新版](../../tests/evidence/creative/campaign-960/)。WebMはゲームのCanvasと音声出力。HTMLのHUDは静止画で確認できる。MP4は先頭4秒が旧版、その後は新版の序盤、強化、連射、第1面ボス、壁、第2面ボスを各4秒。等速抜粋に見出しとカット部の音量フェードを追加した。素材名 bomb.webm は予約した区間名で発動を表さない。
- [魔法のダイジェスト](../../tests/evidence/creative/replay-xHWHVH/cast.json) は入力記録から該当箇所を抽出し、ゲームの描画・音声を再実行したもの。上部表記は編集用。BGMは編集点で実走と位相が異なる。[3案の飛行比較](../../tests/evidence/creative/replay-xHWHVH/design.webm) では各原画を同じ場面に仮適用した。
- [同一入力対照](comparisons.json) のbase-fullとafter-fullはNode・Skia。13,241戦闘tickの入力と記録対象イベントがバイト一致。972,892点、被弾2、f58e26e5。after-front・react・planも別の固定tick試行であり、上表の通常速度結果と混ぜない。Skiaの代替フォントによる文字欠けのある比較用画像は隔離領域に保持した。sliceは調整途中。
- [美術](art-bible.md) ・ [音](audio-bible.md) ・ [課題](quality-gap.json) ・ [仮選定](candidate-selection.json) ・ [素材台帳](asset-manifest.json) ・ [差分の影響](impact-matrix.json) ・ [改修経過](PDCA.md) ・ [ゲート](gate-results.json) ・ [固定依頼の確認](checkpoint.json) ・ [変更分のハッシュ](SHA256.json)

本体は製品コミット de8e2300b993cc68ea2c7554a0bf5237fc19db2c。旧版・今回とも保存形式と戦闘版は同じ。本人のプレイ記録に混ぜないよう専用プロファイルを使った。独立監査前の制作候補。
