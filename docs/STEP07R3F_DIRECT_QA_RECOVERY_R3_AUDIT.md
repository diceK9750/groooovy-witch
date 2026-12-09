# R2 v1.2.39 独立監査・R3限定復旧判断
2026-12-09 JST。Private diceK9750/groooovy-witch、main 671a34d972d14ea8893252c8caaf5fcb6a4fba56。R2依頼 da7147e835745da8cbdc39f3d8a888d95f09fbba blob 51fef45db70d7561087c5dac59bd91d90a5cf224。旧停止9cca74babc0c54037cc9afad4024d21e5c549af7、R2 launcher 681f0eb3c5611f6466616d2bb7ea1f5db9d27bcc はR2依頼の1コミット先（追加4件）、R2停止 141a35b8076775804cc5aaf613a1749ba19688bb は同依頼の1コミット先（追加診断1件）。監査中に復旧報告 a7304dd8b7e3bd7f07b93da129334cbf6f27d454（launcherの1コミット先、報告1件追加）が到着。報告blob ff12af9e964fc21dd779ce37aa327856ebd712f4、冒頭末尾同期一致。全3コミットのpush起因CI0、固定ref・main・既存3論理入力blob9c09e12e7a04ef262fb2c94d0cb1662dd4ecd45b保全。実QA feature未作成、正式実QA RESULTなし。
## 取得した原バイト証拠
|ファイル|blob|bytes|SHA256|
|---|---|---:|---|
|R2 wrapper|7b6a084680256556b82b13b0e6176c88c78deba0|72542|ed99353b64c99d33e0165a370d029ed35cc5035ad37211b48a6a2e0436ffbc28|
|preflight-audit.json|8c7a50c79fd6c472ce27304b65d1516886a465f0|2387|ea3eb605d7af3bc2edb50b4ccc4c573ac7e44dd6bf3c58ffa82d4515a92b09fc|
|wrapper差分patch|0e7f257934f6f31dfdf2067abb263ba47d010490|20305|5c208da47b1695053e43f42491341ff52787daa3bcfdfb301df74bc3a9088cc7|
|事前監査md|13593cdc0f0772e5ad9ee4f36ef0ce111eb2e3fb|4816|1fcb3dd253b63a9828c0e1c1c01cd9fb7a43235b7fc1f3f800df7c500a33da81|
|起動診断725b93fd|1f6c3ad3baebc18f73738bb5481e42d2bb93c643|1509|a3d0168e0524635cd2bd02386b49c037a65e21353d6375cbc8bf07640e55a75a|
原CMD64903 bytes/SHA256 654c8729966afe87248e4a5822f0c45cc6c1981b8e670eafae03cf75c2f9501a、R2と原CMDの埋込runner22724 bytes 全バイト一致、SHA256 a26640f26e873b53d4c2fac812560e04f875225aa9f68fe614b7b7497a5c9a84。R2報告記載の5証拠SHA/bytesと一致。復旧報告本文と固定blob取得済み。
## 失敗の根本原因
R2 wrapper 705行目の `$attrLines=@('/' + $oldDiagnostic + ' -text','/' + $origR1Diag + ' -text')` はカンマ優先（https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_operator_precedence）で意図した2要素にならない。独立静的発見後、Codexの正式復旧報告によりWindows実機でも属性ファイルが1行に連結され、両診断ファイルdirty（M2件）になったことを確認。復旧報告はCtrl-1で本番式ではなく手書き正常文字列を使ったと明記。構文検査は論理欠陥を検出しない。
ChatのLinux Git2.47.3の最小隔離repoで、同じ2パス・LF属性・CRLF合成fixtureを使用。不正1行/正しい2行×core.autocrlf false/true/input の6条件。各不正条件はraw bytes一致・dirty2・unset0・属性警告あり。各正常条件はraw一致・dirty0・unset2・警告なし、さらに診断改変、製品改変、未追跡をすべて検出。Chatにnative PowerShellはないので式のnative再実行やWindows現物の直接検査は行っていない。実機原因はCodex報告、Gitでの対照はChat独立実測として区別。
R03は部分合格（同一runner、厳格origin、証拠限定属性方針採用、属性出力実装NG）、R04はAST・Node等の個別報告を再利用し全体FAIL（実wrapper未検証）、R05 BLOCKED（診断725b93fd、claim false/started false/NOT_RUN、実QA0回）、R06復旧報告・診断同期PASS、正式実QA未実施。C01固定参照PASS/checkout NG、C02〜04 NOT_RUN、C05 GitHub保全PASS、C06 Private/CI0確認・実費未確認、C07維持、C08復旧証拠同期PASS/実QA未受領。Step07全体PARTIAL。旧2試行保全と同一runner使用、最大3走、新規実行重複禁止。
