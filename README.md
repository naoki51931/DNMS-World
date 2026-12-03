# DNMS World

**[概要](#dnms-world) ｜ [インストール方法](#installation) ｜ [Minecraft版DNMSの導入](https://github.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System#install-dnms) ｜ [開発ロードマップ](#roadmap)**

| [Windows](#install-windows) | [Mac](#install-mac) | [Android](#install-android) | [iPhone](#install-iphone) |
| :---: | :---: | :---: | :---: |

[▶ DNMS Worldを起動（公開後）](https://naoki51931.github.io/DNMS-World/)

Minecraft不要の独立型ブロック世界シミュレーター。既存DNMS Fabric 1.21.1版を維持し、共通AIを段階的に接続する。


<a name="installation"></a>

## インストール方法（Windows / Mac / Android / iPhone）

公開予定URL： https://naoki51931.github.io/DNMS-World/

GitHub Pagesの公開成功後に利用できます。PWA版は無料体験版（Non-Serverモード）です。Minecraft、Java、Node.jsのインストールは一般利用者には不要です。ネイティブのEXE、DMG、APK、IPAは配布していません。

| OS | 推奨ブラウザ | インストール先 |
|---|---|---|
| Windows 10 / 11 | Chrome / Edge | スタートメニュー等 |
| macOS | Chrome / Safari（macOS 14以降） | アプリケーション / Dock |
| Android | Chrome | ホーム画面 |
| iPhone | Safari | ホーム画面 |

<a name="install-windows"></a>

### Windows
1. ChromeまたはEdgeで公開URLを開く。
2. アドレスバーのインストールアイコンを選ぶ。Chromeではメニューの「キャスト、保存、共有」→「ページをアプリとしてインストール」からも操作できる。
3. Edgeではメニューの「アプリ」→「このサイトをアプリとしてインストール」を利用できる（バージョンにより位置は異なる）。
4. インストールを確定し、追加されたDNMS Worldを起動する。

<a name="install-mac"></a>

### Mac
1. Chromeで公開URLを開き、Windowsと同様にアプリとしてインストールする。
2. Safariを使う場合はmacOS Sonoma 14以降で公開URLを開き、「ファイル」→「Dockに追加」を選ぶ。
3. 名前をDNMS Worldとして追加し、Dockまたはアプリ一覧から起動する。

<a name="install-android"></a>

### Android
1. Chromeで公開URLを開く。
2. 右上のメニュー（⋮）から「ホーム画面に追加」または「アプリをインストール」を選ぶ。
3. インストールを確定し、ホーム画面のDNMS Worldを起動する。
4. インストール項目がなくショートカット追加のみの場合は、ブラウザ起動になることがある。

<a name="install-iphone"></a>

### iPhone
1. Safariで公開URLを開く。
2. 共有メニュー（四角から上向き矢印）を開く。
3. 「ホーム画面に追加」を選ぶ。「Webアプリとして開く」が表示される場合は有効にする。
4. 「追加」を押し、ホーム画面からDNMS Worldを起動する。

### 操作方法
- PC：W/A/S/Dで移動、Spaceでジャンプ、マウスで視点操作。
- スマートフォン：画面の方向ボタンで移動、Jumpでジャンプ、タッチで視点操作。

### Windows / Macで開発版をローカル起動
Git、JDK 21、Gradle 8.10.2、Node.js 22を準備し、PowerShellまたはターミナルで実行する。

```sh
git clone https://github.com/naoki51931/DNMS-World.git
cd DNMS-World
gradle --no-daemon exportTerrain
cd client
npm install
npm run build
npm run dev -- --host 127.0.0.1
```

Viteが表示するURLを開く。開発サーバーではService Workerが無効なので、PWAの確認にはビルド後に `npx vite preview --host 127.0.0.1` を使用する。

### 注意事項・トラブルシューティング
- 初回はインターネット接続が必要。完全オフライン動作は保証しない。
- WebGL対応ブラウザが必要。表示できない場合はブラウザの更新やGPU設定を確認する。
- 404の場合はGitHub Pagesの公開状況を確認する。管理者は Settings → Pages → Source を GitHub Actions に設定し、DNMS World Pagesを実行する。
- インストール項目の名称はOS・ブラウザのバージョンによって異なる。通常のブラウザ表示でも利用できる。
- ライブNPC、記憶統合、世界巻き戻しなどのサーバー機能は静的Pages版だけでは利用できない。
- 各OSでの実機インストールと公開URLの稼働は未検証。
- 参考：[Chrome公式Webアプリ案内](https://support.google.com/chrome/answer/9658361?hl=ja)

## Non-Serverモード（無料体験版）

GitHub Pagesのトップページで動作する無料体験版です。正式なServerモードとは異なり、機能を限定したブラウザ内シミュレーションです。Javaサーバー不要。初期24体、最大256体の簡易NPCが地形上を移動します。+1 NPC、一時停止、再開、保存、新規世界の操作が可能です。NPC位置・方向・時刻をlocalStorageに約10秒ごとに保存します。端末・ブラウザ間の同期はありません。サイトデータの削除で保存が失われます。画面を閉じたりバックグラウンドに移したりすると世界進行は停止します。

Java版のMIP、人格学習、採掘・建築、世界巻き戻し、恋愛・家族、NPC操作切替は含みません。NPCは簡易ボックス表示で、移動は地形高さに基づく簡易処理です。プレイヤー位置は保存対象外です。既存Javaサーバーとリプレイ機能は変更していません。実機性能・公開状態は未検証です。

## Roadmap
1. Java 21 headless world API and deterministic tests
2. Voxel terrain, collision, gathering and building
3. TypeScript / Three.js browser client
4. Pin and reuse upstream DNMS core; adapter contract tests
5. 24–256 NPCs, memory integration, snapshots and rollback
6. Performance profiling and optional C++ acceleration

## Compatibility
Upstream: https://github.com/naoki51931/DNMS_Doppelganger-NPC-Manegement-System
Minecraft protocol and save-format compatibility are not promised. Existing Fabric code remains unchanged. Shared behavior must be tested against a pinned upstream revision.

## Status
Initial development. No playable release yet.

## Browser preview
With Java 21, Gradle 8.10.2 and Node 22 installed, run:

```sh
gradle exportTerrain
cd client
npm install
npm run dev -- --host 0.0.0.0
```
Open the URL printed by Vite. This preview renders Java-generated terrain; no NPCs or player movement yet.

## DNMSとの責務分離

DNMS本体を分身生成・人格・永続ID・記憶統合・技能学習・人間関係の管理元とする。DNMS-Worldは地形、描画、衝突、身体状態、行動実行、世界スナップショットを担当する。現在の独立生成・ローカル記憶管理は接続前の暫定テスト用であり、DNMSからの生成指示や個体転送は未実装。共通AIの直接再利用は重複実装ではないため維持する。

## 共通World APIの進捗

DNMS本体の DnmsWorldApi を再利用し、NaoSimulation が生成・一覧・時刻取得を実装。V8保存形式でUUIDを永続化し、旧V1〜V7にはスロット由来の暫定UUIDを割り当てる。生成座標は現状、次の区画の基点に限定。WorldApiTest を追加したがCI未確認。Minecraft側Adapter、外部接続、認証、記憶転送は未実装。旧UUIDはDNMS発行IDではなく、世界間の同一性を保証しない。

## 外部World API

環境変数 DNMS_WORLD_TOKEN（32文字以上）を設定すると、127.0.0.1:8080/api/v1/npcs が有効になる。Authorization: Bearer <token> が必要。GET はUUID・座標・体力・tickをJSONで返す。POST はUTF-8の uuid,x,y,z を受け取り、201生成、409重複または上限、400不正座標を返す。既存24人の次の基点は100,1,16。既存ブラウザ操作は維持され、管理元の完全な一本化は未完了。HTTPテスト追加済み、CI未確認。

## 今後の実装

以下は未完了の開発項目。実装済みとCI・実動作検証済みを区別する。

1. CI確認・既存不具合修正
   - DNMS生成API・個体交換形式・管理元認証を実装し、接続テスト後に独立生成とローカル管理の重複経路を無効化する。
2. 個体別の自宅座標管理
3. ベッド・寝室・帰宅行動
4. 個体別人格パラメーター
5. 人格・共有記憶による意思決定
6. 個体別の日課・生活時間
7. 農業・食料備蓄・調理
8. 職業・経済活動・住居管理
9. NPC同士の会話
10. 友情・恋愛・結婚
11. 出産・育児・家族関係
12. 人物台帳の永続化
13. 経験による人格の自動成長
14. 個体別の長期目標
15. 任意の奈央への操作切り替え
16. 世界巻き戻しの完全性検証
17. 256人の長期稼働・負荷試験
18. 性能測定に基づくC++高速化
19. Minecraft版との共通AI互換性検証
20. 無料ゲームとしての一般公開



## 共通World HTTP APIの責務分離
DNMS本体の `org.nagineco.doppel.core.DnmsWorldHttpApi` をHTTP認証・入力解析・JSON応答の唯一の実装元とする。DNMS-Worldはハッシュ検証付きで取得し、旧HTTP実装をDNMS-LEGACYコメントとして無効化する。世界固有の生成・座標・同期・記憶ジャーナル準備はAdapterに残す。Minecraft側HTTP公開、DNMS側クライアント、管理権限一本化、CI検証は今後の実装。


## 共通AI移管バッチ1
RewardEstimate、SharedMemorySearch、MemoryDecision の正式実装をDNMS coreに集約。DNMS-Worldの旧実装はDNMS-LEGACYコメントで無効化し、互換Adapterのみ残す。Gradleで3クラスのblob hashを検証して取得する。Minecraft既存RLP・目標選択への統合、世界IDによる危険記憶分離、CI検証は未完了。今後の共通AI変更はDNMS側で実施する。


## 独立起動・接続バッチ
DNMSの standalone はFabric非依存のCLI接続モジュール。Java 21、Gradle、DNMS_WORLD_TOKEN（32文字以上）、DNMS_WORLD_URL（既定 http://127.0.0.1:8080）を使用。Worldを先に起動し、DNMSリポジトリで gradle -p standalone run --args=list または --args="spawn UUID x y z" を実行する。管理モードではWorldのnext/resetを拒否するが、初期24人生成・他のローカル管理は残る。既存DNMS-LEGACYコメントを維持。接続契約テストを追加したが実行結果は未確認。

## 今後の実装（独立起動バッチ残件）
- 両リポジトリのCI・実World接続・24/256人回帰試験。
- 独立コアへの人格・個体記憶・MIP/RLP/意思決定・技能・人物台帳の統合。
- DNMS主導のUUID発行・永続台帳・初期人口・管理権限一本化、World旧管理処理のコメントアウト。
- 移動・採集・建築・保存・巻き戻しAPIと両Adapter実装。
- 接続先選択・設定保存、世界ID、個体転送、障害時の整合性・再接続。
- Minecraft既存AIとの統合、長期負荷試験、無料公開。


## 移管済み旧コードの削除
共通HTTP API・RewardEstimate・SharedMemorySearch・MemoryDecisionのコメントアウト済み旧実装は削除済み。正式実装はDNMS core、Worldには互換Adapterのみ残す。過去のコメントアウト済みという記述は移管当時の履歴を示す。未移管の稼働中処理と管理モードの制限は維持する。CI・接続検証は未確認。


## 世界ID・生成要求・個体台帳の連携
DNMS standalone の `next-world root [expected-world-uuid]` は認証APIで世界IDを取得し、世界別 spawn.pending を使用して生成後 population.csv を更新する。旧 next は互換用。世界IDの前後照合は行うが、サーバー側の原子的な世界ID条件付き生成ではない。

### 今後の実装
- 世界ID条件付き生成・生成と保存の一貫性・台帳自動復元・初期24人の管理権限統合。
- 世界保存・巻き戻し制御の共通化、既存セーブ互換性、実接続・回帰・256人負荷テスト。
- CI未確認。共通コアへの移管は独立DNMS実行時の完全統合を意味しない。


### 保存障害対策・チェックポイント共通化
API生成はチェックポイント成功後に応答し、失敗時は変更操作を停止する。同一UUIDの再要求で保存を再試行する。CheckpointPolicy は世代ID・1200tick判定・最新ポインタ更新を担当する。
今後の実装: 初期24人の権限統合、台帳復元、保存失敗の完全ロールバック、電源断耐性、Minecraft側統合、CI・実接続・負荷検証。回帰テスト追加済み、実行未確認。


### 保存整合性改善（2026-11）
Worldの共通17ソースは固定コミットとblobハッシュで検証する。最新世代ポインタを正式な復元基準とし、latest.binは互換用ミラーとする。保存ディレクトリは排他ロックし、初期化失敗時に解放する。既存履歴がある場合のポインタ消失は自動復元せず停止する。
今後の実装: 巻き戻し世代付き生成要求、未完了世代の識別・容量管理、電源断耐性、世界ID復旧・複製、初期人口管理、台帳復元、完全ロールバック、0人対応、認証必須化、回帰・実接続テスト。CI未確認。


### 接続・保存安全性の追加改善
管理APIは世界UUIDヘッダー必須。CLIは世界IDを取得し、旧nextではなくnext-worldを使用する。チェックポイントファイルとポインタのforce、例外時の未公開世代削除、同日MIP再実行拒否、空人口の復元条件とMIPガードを追加。記憶初期化失敗時は停止する。
今後の実装: 巻き戻し世代ID、初期24人の権限移管、完全ロールバック、容量管理、台帳復元、旧UUID移行、世界複製・ID復旧、強制終了時の世代識別、空人口の統合テスト。コンパイル・CI・実接続未検証。


### 時間軸識別
管理APIは X-DNMS-World と X-DNMS-Epoch を要求する。timeline-id.txt を永続化し、巻き戻し前に更新する（失敗した巻き戻しでも旧要求は無効）。CLIの生成保留台帳は world UUID / epoch UUID / spawn.pending に分離する。旧台帳は自動再送しない。今後の実装: 初期24人の権限移管、容量管理、台帳復元、旧UUID移行、世界複製、完全ロールバック、強制終了耐性、実接続・巻き戻し回帰試験。


### 重大障害対策
MIPは作業コピーで実行し成功後に切替。新規保存は incomplete マーカーで未完了状態を識別する。dnms.minFreeBytes（既定268435456）で空き容量を確認し、履歴を自動削除しない。world-id.backup から欠落したIDを復元し、不一致時は停止する。個体台帳は epoch/world UUID 別に保存する。
今後の実装: 完全な原子性とロールバック、ディレクトリ同期、旧世代の検証、容量上限と保全方針、初期24人の権限移管、台帳の検証付き復元、Minecraft互換性、負荷・障害試験。今回のコードは実行未検証。


## スマホPWAプレビュー
Java 21 / Gradleで `gradle exportTerrain` を実行し、clientで `npm install && npm run build` を実行する。生成された client/dist をHTTPSの静的Webサーバーで配信する。Android ChromeまたはiPhone Safariのホーム画面追加機能を利用する。Service Workerは本番ビルドかつsecure contextのみ有効。初回オンライン読み込み後の静的プレビューキャッシュであり、完全オフライン動作、ライブNPC接続、スマホ実機でのインストールは未検証。管理APIや認証情報はキャッシュしない。SVGアイコンの対応は端末依存。


## ポータブル会話・感情ポリシー
DNMS `portable/chat-policy.ts` を会話判断・感情更新・命令判定・採掘対象・帰還条件の実装元とする。Worldブラウザは固定コミットとGit blobハッシュを検証してビルド時に取得する。物理移動とUI、保存媒体はWorld側。Java/Fabricへの接続、記憶統合、共通テスト、CI・実動作確認は未完了。


## 会話記憶・MIP・5日間保持（2026-12-04）
- DNMS本体の `portable/memory-policy.ts` を共通実装元とする。WorldとChatRoomは固定コミットとGit blobハッシュを検証して取得する。
- 個別会話を記録し、MIPで指示・約束・知識・一般会話に分類して共有索引を生成する。原文の短縮であり、LLMによる意味的要約ではない。個別指示の所有者を保持し、他NPCへの命令と混同しないこと。
- 通常の記憶検索は実時間の直近5日（120時間）に限定する。期限超過分は原文と共有索引情報をZIP（Deflate、memory.json）に格納し、ブラウザIndexedDBの dnms-memory-archives に保存する。World/ChatRoomの名前空間を分離する。
- 起動時、MIP実行時および60秒間隔で期限を確認する。ZIP保存成功後にのみ対象原文・索引を現役記憶から除外する。失敗時は原文を保持する。ブラウザ終了中は処理しない。
- MIPはWorldでは24000シミュレーションtickごと、ChatRoomではローカル日付変更時に実行する。手動実行と直近20件のログ表示あり。ブラウザ版のMIPログは最大365件を保存する。
- 未完了: Minecraft/Java側の5日保持・ZIP適用、既存チャット表示履歴への期限適用、旧履歴移行、ZIP一覧・取得・復元UI、アプリ間の記憶同期、意味的要約、記憶による自律意思決定、長期容量管理、CI・実機検証。現状はブラウザごとのローカル記憶であり、3アプリの実データ共有ではない。


## ブラウザ版サーバー停止モード
「サーバー停止」でNPC自律活動・シミュレーションtickを停止し、停止状態をlocalStorageに保存する。再読み込み後も停止を維持し、「サーバー再開」で再開する。停止時に現行セーブを保存する。これはローカルシミュレーション停止であり、外部Javaサーバーのプロセス停止ではない。カメラ・手動操作・記憶保管処理は停止対象外。CI未確認。
