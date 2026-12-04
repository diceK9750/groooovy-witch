# Step 01 技術・入力・UI設計 v1.2.3
No.001–010,013–017,075–100,114–117。設計のみ、コード/依存/CI未作成。
## 予定構成
index.html、styles/、src/main.js、src/core/{clock,run-state,rng,collision,events}.js、src/input/{keyboard,gamepad,touch,resolve}.js、src/game/{player,combat,enemies,stage,score}.js、src/render/、src/audio/、src/ui/、src/storage/、data/、assets/、tests/{unit,integration,e2e}/。HTML/CSS/JS ES modules、Canvas2D、外部runtimeなし。ロジックはDOM/描画から独立、描画は読取専用状態。data schemaVersion/balanceVersion/id/unit/source/confidence。Nodeは開発専用、HTTP(S)静的、必要なテスト依存をlockfileで固定、Playwright候補。CI/依存導入は今回禁止。
固定tick1/60、rAF描画、accumulator最大5tick/フレーム、delta上限0.1秒、停止250ms以上は自動ポーズ候補。再開accumulator=0。座標内部1/1024論理px量子化候補、RATE/ENE整数、斜め正規化。xorshift32非zero seed、演出乱数別、生成ID・反復順固定。入力再現記録tick/ベクトル/3bit/bomb edge/pause、個人情報不要。主要ブラウザの同入力列スコア・tick hashを比較する。数学関数差の評価は実装後。
状態 BOOT→TITLE→TUTORIAL/PRACTICE/START→ROAD→BOSS→TRANSITION/RESULT。PAUSEDは直交状態、停止理由set(manual,blur,hidden,portrait,disconnect,stall)、理由がすべて解消しても手動再開。再開操作の戦闘流用なし。blur/visibilitychange/pagehide/切断/回転で全入力解除、キーの再押下/ゲームパッド中立化が必要。pointercancel/lostcaptureは当該指解除、安全状態喪失時は全解除＋ポーズ。
## PC
戦闘マウスなし、メニューのみ。KeyboardEvent.code: WASD/矢印OR、反対相殺、後J/Z・上下K/X・前L/C・ボムSpace/V・Escポーズ。repeatでedge再発動なし。ゲーム外ではブラウザ通常操作。Gamepad standard index 1前、0後、3上下、2ボム、9START/Menu、12–15十字、axes0/1左stick。標準外は警告、使用pad1台固定、切断自動ポーズ。メニュー決定index0/Enter、戻るindex1/Esc、方向移動。PC移動優先:キーボード有効ベクトル＞十字＞左stick。deadzone円形0.18、外側速度=(min(1,r)−.18)/.82×220、方向保持。斜め正規化。PC内の通常攻撃はOR。PC/touch混在機器は開始前明示モード、autoはタッチ能力/直近明示操作を参考、途中変更は停止中設定のみ、入力リセット。マウス戦闘入力は常に拒否。
## スマホ
pointerId別の開始役割 move/pad/attack/bomb/pause/ignored 固定。ゲームほぼ全域からmove（HUD/操作部除外）、最初の有効move指だけ保持、他は無視して再touch必要。pad最初の有効1指、中心保持含め常に優先、8方向・中心deadzone半径15%・外は45度方向丸め、外へ滑っても役割固定。pad解除時move指保持なら復帰。move指目標はCSS y−24px→論理変換→clamp、最大220px/s、距離が1tick移動以下は目標到達しオーバーシュートなし、離すと停止。move指がHUD/攻撃上を通過しても誤発動なし。
attack指は個別に開始ボタンから3領域だけスライド。pointer captureし座標判定、pointerenter/leave依存なし。3ボタン間三角形/外周12CSS px内は直前攻撃継続、大きく外れたら停止、再入場はボタンbit再取得。ボム/ポーズ領域は隙間から除外し攻撃停止、ボム/ポーズへ役割変更しない。指離し/cancel/lostcaptureで解除。ボム・ポーズは独立した開始タッチのみ。touch-action:noneは戦闘領域/操作部に限定、スクロール/コンテキストメニュー誤発動防止。
3bit(R,V,F):000停止、001前、010上下、011上下、100後、101上下、110上下、111上下。VまたはF&Rで上下、単一系統。BOMB edge別・同tick1回・予約/長押し不可。入力保持と通常発射は別。
## 表示
960×540、HUD y0–55、戦闘y56–540。sprite72×64、箒アンカー(36,48)、自機中心アンカーx36–924,y104–524、被弾楕円半径10×6、取得半径18。安全領域を除くviewportに16:9 contain、座標変換は同rect、DPRは描画だけ（上限2候補）。横画面スマホで余白優先の左下pad、右diamond（上↕、左←、右→、下★）、ボムは独立・8px以上離す。通常直径clamp(44,高さ×0.14,70)CSS px、pad直径clamp(88,高さ×.32,136)、サイズ75–150%・透明度30–100%・初期65%不透明度。44px以上/安全域/非重複に制約、余白不足時overlay、極小画面は横向き案内。PC戦闘touch UIなし。タイトル/設定/練習/記録/結果はDOMフォーカス対応。右上ポーズ。開始ユーザー操作内でfullscreen試行・音声resume、拒否時通常表示・無音でも継続。スマホ縦向きで自動停止→横向き案内→手動再開。Esc全画面解除時もポーズ、サイズ変更で速度/座標を変更しない。
## 保存・性能
localStorage groooovy-witch:settings:v1 / records:v1、schemaVersion/balanceVersion、範囲検証・移行・破損通知/初期化、保存拒否ならセッションのみ。TOP10はscore降順→被弾昇順→面降順→記録連番昇順。run ID重複防止、記録は本番のみ。練習2は本番到達後解放。練習1は本番初期値、練習2はLIFE4・全武器Lv3・ENE100内部・RATE16候補、持越しなし。リザルト独自文言、得点節目5/10/15/20/35/45/50万、2面クリアは別タグ。ユーザー操作時PNG/Clipboard、非対応はテキスト選択/ブラウザ保存。ローカル記録に改変耐性なし。外部分析/オンラインランキング/PWAなし。
描画順背景→演出→自機敵→敵弾危険予兆→HUD/操作。負荷予算候補:敵32同時、敵弾256、自機弾128、粒子400/軽減100、SE同時8。上限時に既存判定を黙って削除せず、新規発射を固定ルールで抑制、ログとテスト、出現表で上限内に調整。60fps目標、frame time中央値/p95/端末/ブラウザ/面を記録。物理端末未測定。
根拠: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events ; https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API ; https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API ; https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen 。ブラウザ制約は機能検出と実機で検証。
