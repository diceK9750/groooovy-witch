# 原作調査・証拠台帳

対象: PlayStation版『テイルズ オブ ファンタジア』のミニゲーム GROOVYアーチェ。ゲーム性を参考に独自ゲームを制作。以下はこれまでの調査報告と監査原文の整理であり、今回のStep 00で原作実機・映像を再計測した結果ではない。

## 確度の区分
- source-supported: 既存調査で二次資料が支持（実機未検証）。
- observed: 実機/映像計測等による観測。現時点ではフレーム単位計測未実施。
- design: 本作独自の承認済み方針。
- provisional: 初期設定/要検証。
- conflict: 出典間の相違。

## 原作を参考に維持する中核（既存調査で支持）
1P横スクロール、十字キー移動、○前方・×後方・同時押し上下・□特殊攻撃、STARTポーズ。通常攻撃3系統×3段階。ENE、RATE、被弾時RATE半減、攻撃を控えるRATE戦術、2面条件（20万点かつ被弾2回以下）、アイテム、5種類のボーナスを参考とする。原作の2P/不具合は非再現。画面や数値を厳密に一致させるとは主張しない。

原作武器名（調査時の記録、実機未確認）: 前方 プチショット/ワイドショット/ファイアーレーザー、後方 リバースショット/アイスショット/フリーズランサー、上下 バウンドショット/サイドウォール/スパークウェーブ。上下Lv3の小型通常弾消去は資料支持、引き寄せの詳細は不明。

## 敵・行動パターンの参照（既存調査の二次資料による記録）
| 原作の敵 | 基礎点（資料値） | 行動の概要 |
|---|---:|---|
| G・ビー | 80 | 直進編隊 |
| スパイラル・ビー | 100 | ジグザグ編隊 |
| バットアイ | 10 | アイテムを落とす |
| アウル | 120 | 待機・攻撃後突進 |
| キラーヴァルチャー | 160 | 射撃・高速突進 |
| ピヨピヨ | 100 | 斜めに曲がる編隊 |
| チュンチュン | 100 | 大編隊・一斉突進 |
| ガスクラウド | 200 | 後方出現・射撃 |
| スモッグ | 800 | 後方から追尾 |
| プチデビル | 1400 | 大きな火球 |
| カトルフィッシュ | 400 | 上下移動後突進 |
| インプルスス | 1000 | 第2面・後方レーザー |
| イエローカトルフィッシュ | 200 | 第2面・高速の弧 |
| クリスタル | 100/1000 | 第2面・固定/直進の資料差 |
| リビングソード | 120 | 第2面・上下から突進 |

原作ボス: フライングボーン（8の字移動）、テイルオブガーディアン（円運動・凍結攻撃）。名称/造形を本作へ流用しない。上表の基礎点を検証済み値として固定しない。ボスの4000/10000点は本作の試算で出た例であり原作値ではない。

## 主要な未確認・矛盾
自機速度、連射周期・武器威力、敵の座標・時刻・HP、被弾判定、初期LIFE、被弾時の武器弱体化、正確なRATE式/上限/閾値再通過、ボム消費/無敵時間、ボーナス報酬・周期、RATEと弾数/弾速の関係、ボス中のRATE上昇停止、結晶の点数・挙動。実測・追加資料が得られない場合はprovisional/conflictのまま設定化し、独自バランスで検証する。

## 出典（監査当時の記録、今回新規取得ではない）
https://www.mj-phantasian.net/top/ps/groovy.html （攻略資料。ページ直接取得は失敗したが検索結果の記述を確認）
https://w.atwiki.jp/talesofdic/pages/11909.html （攻略辞典）
https://w.atwiki.jp/talesofdic/pages/2056.html （上下Lv3の小型弾消去）
https://learn.chatgpt.com/docs/agent-configuration/agents-md （Codex指示ファイル）
https://learn.chatgpt.com/docs/codex/cli （Codex CLI/レビュー）
https://cli.github.com/manual/gh_repo_create （private repo作成）
https://cli.github.com/manual/gh_auth_login （既存認証の確認・認証）
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site （非公開repoとサイト公開範囲の相違）
https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events （pointer captureとtouch-action）
https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API （全画面制約）
https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage （保存制約）

プレイ動画候補（前回の調査記録、全編フレーム解析未実施）:
- https://www.youtube.com/watch?v=Tz-vJiPKVoE
- https://www.youtube.com/watch?v=V2OGoS0FVh4

Step 01で原作出典の有効性を再確認し、観測対象/機種/時刻/根拠/計算式/不確実性を追記する。ROMの取得や原作画像・音楽・コードのコピーは行わない。

## Step 01追加照合 2026-12-04
R01 https://www.4gamer.net/games/327/G032798/20220128022/ (2022-02-17開発者インタビュー): PS追加要素の開発経緯を本人発言で確認。内部数値の証拠ではない。
R02 https://www.mj-phantasian.net/top/ps/groovy.html : 直接open失敗、検索索引本文を再確認。3系統、半減、攻撃入力有無によるRATE、ボム、5ボーナス、敵、2面条件、低得点敵回避戦術。4000/10000は同資料に両ボス基礎点の記載あり（単一資料支持、実測なし）。10万点以上最高武器弱体化もゲーム内ヒントとされる記述を確認したため「資料記載なし」ではなく「単一資料支持、実測なし」、既定OFF維持。上下Lv3の引き寄せ・通常弾消去、距離依存弾速の記載あり。正確な式/上限/ボス自然RATE停止/RATEと弾数関係は未確定。
R03 https://w.atwiki.jp/talesofdic/pages/11909.html を直接取得、進出条件・敵種を照合。https://w.atwiki.jp/talesofdic/pages/7090.html :結晶100点/固定対R02の1000/直進=conflict。https://w.atwiki.jp/talesofdic/pages/2056.html :小型弾消去支持。
R04 https://restalittle.blog.fc2.com/blog-entry-106.html :ゲーム内説明を転記するプレイ日記。操作を支持。
R05 https://www.mj-phantasian.net/cgi/cm/bbs.php?g=top&l=4 (2005年9–10月):プレイヤーの自己申告、序盤回避・右端RATEUP・無被弾・ボス点支持。2P/裏技混入不明、独立実測とはしない。
R06 https://urawaza.in/ps/teoffa.htm :ボム中にも通常攻撃可能とするプレイヤー報告。承認済み本作のボム中通常発射停止/自動再開を変更しない。特殊ボーナス挙動は未確認。
R07 https://tales-ch.jp/titles/top/ 公式作品情報、https://www.itmedia.co.jp/mobile/articles/0411/19/news105.html (2004-11-19)、https://www.itmedia.co.jp/mobile/spv/0709/05/news099.html (2007-09-05):携帯移植/追加面をPSと混同しない。
R08 YouTube検索で https://www.youtube.com/watch?v=tJ1vItdp6uM (2024-12-13 PS版実況)確認。旧動画Tz-vJiPKVoE/V2OGoS0FVh4は直接open失敗。映像フレーム取得/計測不可。X検索に有用な検証記録なし。実測値を捏造しない。
測定計画:合法的なPS実機/動画の版・fps・画面矩形・時刻を記録、連続フレーム座標から幅正規化→960換算、9武器の周期、RATE入力/非入力/被弾/ボム/ボス、出現時刻・点数差・HP・ボス時間を複数試行。PAL/NTSC/編集/フレーム落ち/丸めを区別。無断ROM取得/素材抽出なし。observed=0、確認できない値はprovisional/conflictのまま。
