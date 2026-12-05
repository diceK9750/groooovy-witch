# 承認・意思決定記録

## D001: 基本仕様（ユーザー承認済み）
友人と共有、PC/スマホのブラウザ、原作ゲーム性の忠実な再構築＋現代向け最適化、オリジナル魔女・ファンタジー、高精細ドット絵、横画面、1P専用。スマホS01〜S23とPC P01〜P03は後発承認を優先した統合仕様をSPECに収録。PC戦闘マウス不要。

## D002: タイトル（ユーザー承認済み）
GROOOOVY WITCH!!!（O4個、!3個、サブタイトルなし）。旧案を置換。

## D003: v1.2・Step 00（ユーザー承認済み）
案件: GROOOOVY-WITCH-20261204 / 依頼: CODEX-GW-00 / 同期: v1.2.1

ユーザーの承認文（本会話から転記）:
> 制作仕様v1.2の全117項目の監査修正・補強、追加監査事項、GitHub・Codex連携設計をすべて承認します。ゲーム本体はまだ生成せず、Step 00のGitHub連携準備のみ進めてください。新規リポジトリはdiceK9750/groooovy-witchのPrivateとし、既存リポジトリの変更と外部公開は禁止します。

許可: 新規Private repo作成、Windowsでの既存認証/環境の確認、承認済み文書の登録・初期コミット・private push・読み戻し、結果報告。
禁止: 既存の別repo変更、外部公開、Pages、有料契約、招待や追加権限変更、ゲーム実装、ゲーム素材生成、Step 01以降。

## D004: 準備手段（AIの実行上の決定）
ChatGPTの接続先アカウントは `diceK9750` と確認済み。対象repoの直接取得はHTTP 404（存在しないかアクセス不可）。新規repo作成操作をこのChatから直接実行できないため、Codexへ単一ZIPで準備を依頼する。Windows側の実認証・保存先・リモート状態・書き込み権限は未確認。候補ローカルパス: `J:\Codex\groooovy-witch`。安全な事前確認を行い、衝突時は停止。内容の変更ではなく実行経路の決定。

## D005 Step00完了監査・Step01承認（2026-12-04）
CODEX-GW-00/v1.2.1、初期commit 33dbf2ae4ff792f2ae4793101bdcb10d4e2d22ee、Chat独立11/11 blob SHA一致、117/117項目、S00-07 PASS。Windows/Pages/cleanはCodex実機報告、受入9/9。同期v1.2.2。ユーザー承認文:
> Step 00の完了監査結果を承認します。Step 01の原作追加調査・詳細設計・バランス検証・素材設計・技術設計・GitHubへの設計文書登録を承認し、AI主導で進めてください。ゲーム本体の実装・完成素材生成・外部公開はまだ行わないでください。
## D006 Step01 AI決定 CHAT-GW-01/v1.2.3
9武器/15敵/2面/2ボス/5ボーナスの仮値、入力/描画/保存、素材品質、15ケース数値モデルを設計。原作弱体化・ボム併用の資料は追記、上位仕様維持。Private短命branchで文書登録し、差分・SHA・競合なしを確認した場合のみmain統合。Step02/ゲーム/素材/CI/公開/友人配布未承認。

## D007 Step01設計成果承認・Step02実行承認（2026-12-04）
案件 GROOOOVY-WITCH-20261204 / CODEX-GW-02 / 同期v1.2.4。Step01設計基準 defc5bf764645363c28ca58ada5d4f36f958f3e0。
ユーザー承認文:
> Step 01の詳細設計・数値検証・GitHub登録結果を承認します。未確認事項は暫定値として管理してください。Step 02のCodexによるゲームエンジン制作・検証・改善・Git管理を承認します。完成素材生成、Step 03以降、外部公開は禁止します。
許可: Codexの同期・独立設計レビュー、エンジン・入力・移動・衝突・固定時間・基礎描画・検証UI、仮図形、テスト・改善・Private Git管理。未確認数値は暫定。完了素材・Step03以降・外部公開禁止。Step01のPARTIAL判定は保持する。
## D008 AIによるStep02実行方法の決定
依頼 docs/requests/CODEX-GW-02_REQUEST.txt をmainに登録してCodexが直接読む。CODEX-GW-02の実装は feature/step-02-engine に分離、Private push・読戻し・RESULT後停止。mainへの統合はChat独立監査後とする。実行時依存なし、必要最小限の開発/検証用依存のみ、CI未承認。実装テストと物理端末検証を区別。GitHub内結果正本と実機ダウンロードRESULTで再入力を最小化する。承認済み117項目・上位操作は変更しない。

## D009 Step02/02R1成果承認・Step03実行承認（2026-12-04）
案件 GROOOOVY-WITCH-20261204 / CODEX-GW-03 / 同期v1.2.7。Step02統合基準 9ba5cf1e9026c21d31b5ffdf045efb27aed7a968。受入9 PASS/3 PARTIAL、R1-01模擬入力解消、物理機器NOT_RUN。Chat監査 docs/STEP02_CHAT_AUDIT.md。
ユーザー承認文:
> Step 02およびStep 02R1の実装・検証・独立監査・main統合結果を承認します。物理機器の未試験事項は後続工程へ繰り越します。Step 03のCodexによる戦闘システム制作・検証・改善・Git管理を承認します。Step 04以降、完成素材生成、外部公開は禁止します。
許可: Step03戦闘ロジック・診断用有限fixture・仮図形・最小検証UI、実装検証改善、Private Git管理。物理試験繰越を承認済み。Step04以降、完成素材、CI、外部公開は禁止。
## D010 AIによるStep03実行方法
docs/requests/CODEX-GW-03_REQUEST.txt をmainに登録し、Codexは feature/step-03-combat で実装。既存Step02診断・操作の回帰を維持、STEP01_BALANCEの固定イベント15ケースを同じ戦闘得点reducerで照合し、物理プレイと混同しない。第2面進出/引継ぎの純粋なルール境界だけを試験し実ステージは作らない。物理端末/パッドはStep07、タイトル回復導線はStep06。仮値は根拠と版を記録。Private push・結果保存後停止、main統合はChat独立監査後。新たな素材・公開・権限変更・他repo変更なし。

## D011 Step03/03R1成果承認・Step04実行承認（2026-12-04）
案件 GROOOOVY-WITCH-20261204 / CODEX-GW-04 / 同期v1.2.10。戦闘統合基準 f4c78a7f6c5ae8818a559c3ac67ef223a2ef50ba、S03-09 PASS（全15ケース完全一致）、11 PASS/1 PARTIAL、物理機器NOT_RUN。Chat監査 docs/STEP03_CHAT_AUDIT.md。
ユーザー承認文:
> Step 03およびStep 03R1の実装・検証・独立監査・main統合結果を承認します。未検証事項は後続工程へ繰り越します。Step 04のCodexによる敵・ステージ・ボス制作、実ゲームのバランス検証・改善・Git管理を承認します。Step 05以降、完成素材生成、外部公開は禁止します。
許可: 15敵・2面・2ボス・障害物・進行・実入力バランス検証と暫定値の根拠付き改善、仮図形・最小限の検証表示・リプレイ・Private Git管理。未検証繰越を承認、原作値は暫定。Step05以降、完成素材、CI、公開/配布は禁止。
## D012 AIによるStep04実行方法
docs/requests/CODEX-GW-04_REQUEST.txt をmainへ登録し、Codexは feature/step-04-stages で本番2面を実装。旧Step02/03/R1全回帰と固定モデル15件を保全。初期設計15敵/52波全列/178生成tick・ID・位置・ドロップを機械照合して転記ミスを防ぐ。実際の通常入力による20万点/被弾2回以下・両面クリアの再現ログを必須目標にし、外生イベント/試験fixtureと区別。仮値の調整は版・理由・前後比較・回帰を保存し上位仕様を変更しない。物理機器はStep07、タイトル回復はStep06。Private push/readback/RESULT後停止、main統合はChat独立監査後。完成素材・公開・権限・他repo変更なし。

## D013 Step04/04R1成果承認・Step05実行承認（2026-12-05）
案件 GROOOOVY-WITCH-20261204 / CODEX-GW-05 / 同期v1.2.13。承認済み本番基準 20907b22c8b52743122a620ad549c5520614b338。11 PASS/1 PARTIAL、独立再生11/11、R1-01/02/03は検証範囲で解消。監査 docs/STEP04_CHAT_AUDIT.md。
ユーザー承認文:
> Step 04およびStep 04R1の実装・検証・独立監査・main統合結果を承認します。未検証事項は後続工程へ繰り越します。Step 05のグラフィック・音楽制作について、最適なAIの役割分担、素材制作、組み込み、品質・性能検証、改善・Git管理を承認します。Step 06以降と外部公開は禁止します。
許可: Step05の画像・音楽/効果音・AI分担・組み込み・品質性能検証・改善・Private Git管理。物理機器/原作/人間難度の未検証繰越。Step06以降、外部公開/配布、CI、新規課金、権限/他repo変更は禁止。
## D014 AIによるStep05実行方法
docs/STEP05_ART_AUDIO_SPEC.md と docs/requests/CODEX-GW-05_REQUEST.txt を正本へ。Chatがアート/音楽制作監督と監査、Codexが既存経路の実可用性・権利/費用確認、ピクセル作画/加工・独自作曲/合成・統合・試験・Git。専門AIは品質向上と直接連携が確認できる場合に選択。新規費用・機密送信・無断環境変更なし。代表基準sprite/背景/音先行ゲート、必要なら改善またはChatへ依頼、合格後量産。ゲームbalanceVersion step04-stages-3不変、assetVersion分離、旧98/15/11再現全回帰、素材版/生成元/権利/sha256/証拠。専用 feature/step-05-assets でPrivate push、main統合はChat独立監査後。完了時ユーザーに「結果確認」を促す。GitHub RESULT直接取得を標準、添付は失敗時のみ。Step06以降・公開禁止。
