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
