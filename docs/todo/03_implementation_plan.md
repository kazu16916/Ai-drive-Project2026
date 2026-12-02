# TODOアプリ V1 実装手順書

## 1. 実装方針

`01_requirements.md`と`02_design.md`に基づき、既存のExpress＋TypeScript＋EJSサイトにTODO機能を追加する。

既存の`/`、`/api/db-check`、`/db-sample`などの機能は維持する。既存の`db.ts`にあるNeon PostgreSQLへの接続設定を再利用し、新しいDB接続は作成しない。

実装は小さな工程に分け、各工程でビルドや動作確認を行う。問題が発生した場合は、直前に変更したファイルから確認する。

## 2. 実装前の既存環境確認

### 工程1：既存ファイルと環境の確認

**対象ファイル：**
- `index.ts`
- `db.ts`
- `tsconfig.json`
- `package.json`
- `.env`

**作業内容：**

既存のExpress設定、DB接続、TypeScriptのコンパイル設定、npmスクリプトを確認する。

現在の構成は以下のとおり。

- 開発起動：`npm run dev`
- ビルド：`npm run build`
- 本番起動：`npm start`
- DB接続：`db.ts`の`pool`
- DB接続情報：`DATABASE_URL`

`.env`にDATABASE_URLが設定されていることを確認する。実際の接続文字列はGitHubに公開しない。

**確認コマンド：**

```powershell
npm ci
npm run build
```

**期待結果：**

依存パッケージがインストールされ、既存のTypeScriptコードが正常にコンパイルされる。

**失敗時に最初に見る場所：**

`package.json`、`tsconfig.json`、`.env`、`db.ts`の順に確認する。

## 3. TODO用DBテーブルの準備

### 工程2：SQLファイルをGitに保存する

**対象ファイル：**

`sql/todo/020_create_todo_tasks.sql`

**作業内容：**

TODO用テーブルを作成するSQLファイルを新規作成する。

テーブル名は`todo_tasks`とし、以下のカラムを用意する。

| カラム | 型 | 制約 |
|---|---|---|
| id | SERIAL | PRIMARY KEY |
| title | VARCHAR(100) | NOT NULL |
| completed | BOOLEAN | NOT NULL DEFAULT FALSE |

SQLファイルにはCREATE TABLE文を記載する。

この工程ではSQLファイルを作成してGitで管理するところまでとし、DBへの実行は行わない。

**確認コマンド：**

```powershell
git status
```

**期待結果：**

`sql/todo/020_create_todo_tasks.sql`が新規ファイルとして表示される。

**失敗時に最初に見る場所：**

SQLファイルの保存場所とファイル名を確認する。

### 工程3：Neon SQL EditorでSQLを手動実行する

**対象：**

Neon PostgreSQL

**作業内容：**

1. Neonの管理画面を開く。
2. SQL Editorを開く。
3. 工程2で作成したSQLの内容を貼り付ける。
4. SQLを実行する。
5. テーブルが作成されたことを確認する。

**確認SQL：**

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'todo_tasks'
ORDER BY ordinal_position;
```

**期待結果：**

`id`、`title`、`completed`の3カラムが確認できる。

**失敗時に最初に見る場所：**

SQLの構文、テーブル名、Neonの接続先DBを確認する。

SQLのGitへの保存とNeonへの実行は別の作業として管理する。

## 4. TODO用バックエンドの作成

### 工程4：Modelを作成する

**対象ファイル：**

`src/apps/todo/todoModel.ts`

**作業内容：**

DB操作を担当するModelを作成する。

既存の`db.ts`から`pool`をimportし、以下の4つの処理を実装する。

- TODO一覧取得
- TODO登録
- 完了状態の更新
- TODO削除

SQLの実行にはプレースホルダーを使用し、SQLインジェクションを防ぐ。

**確認コマンド：**

```powershell
npm run build
```

**期待結果：**

TypeScriptのコンパイルエラーが発生しない。

**失敗時に最初に見る場所：**

`todoModel.ts`のimport先、型定義、SQL文、`db.ts`との接続を確認する。

### 工程5：Controllerを作成する

**対象ファイル：**

`src/apps/todo/todoController.ts`

**作業内容：**

APIから受け取ったリクエストを処理するControllerを作成する。

以下の4機能を実装する。

- GET：一覧取得
- POST：TODO登録
- PATCH：完了状態の更新
- DELETE：TODO削除

入力値の検証を行い、正常時は共通仕様に従ったJSONを返す。

エラー時は400、422、404、500、503を使い分ける。

**確認コマンド：**

```powershell
npm run build
```

**期待結果：**

Controllerの型エラーが発生せず、正常にコンパイルできる。

**失敗時に最初に見る場所：**

リクエストの型、入力チェック、Modelの呼び出し、レスポンス形式を確認する。

### 工程6：Routerを作成する

**対象ファイル：**

`src/apps/todo/todoRouter.ts`

**作業内容：**

Express Routerを使用して、以下の4つのAPIを登録する。

| メソッド | URL | 処理 |
|---|---|---|
| GET | / | 一覧取得 |
| POST | / | 登録 |
| PATCH | /:id | 完了状態の更新 |
| DELETE | /:id | 削除 |

各ルートから対応するControllerを呼び出す。

**確認コマンド：**

```powershell
npm run build
```

**期待結果：**

Routerが正常にコンパイルできる。

**失敗時に最初に見る場所：**

RouterからControllerへのimport先と、HTTPメソッド・URLの指定を確認する。

## 5. index.tsへの登録

### 工程7：既存ExpressアプリにTODO機能を追加する

**対象ファイル：**

`index.ts`

**作業内容：**

既存のExpress設定やルートを削除せず、必要な変更だけを追加する。

1. todoRouterをimportする。
2. JSON形式のリクエストを受け取るため、`express.json()`を追加する。
3. `/todo`でTODO画面を表示するルートを追加する。
4. `/api/v1/todos`にtodoRouterを登録する。

既存の`/`、`/api/db-check`、`/db-sample`は変更しない。

既存の`express.urlencoded()`、静的ファイル設定、EJS設定も維持する。

**確認コマンド：**

```powershell
npm run build
```

**期待結果：**

ビルドが成功し、既存ルートを残した状態でTODO用ルートが登録される。

**失敗時に最初に見る場所：**

`index.ts`のimport文、ミドルウェアの順番、Routerの登録パスを確認する。

## 6. TypeScript設定の変更

### 工程8：新しいTypeScriptファイルをコンパイル対象にする

**対象ファイル：**

`tsconfig.json`

**作業内容：**

現在の設定では`include`が`index.ts`のみになっているため、追加した`src/apps/todo/`内のTypeScriptファイルもコンパイル対象にする。

既存のcompilerOptionsは必要がない限り変更せず、includeを追加・調整する。

**確認コマンド：**

```powershell
npm run build
```

**期待結果：**

`index.ts`と`src/apps/todo/`内のTypeScriptファイルがすべてコンパイルされ、`dist`に出力される。

**失敗時に最初に見る場所：**

`tsconfig.json`のincludeと、各ファイルのimport先を確認する。

## 7. TODO画面の作成

### 工程9：EJS画面を作成する

**対象ファイル：**

`views/todo/index.ejs`

**作業内容：**

TODO画面を作成する。

以下の要素を用意する。

- TODOタイトル入力欄
- 登録ボタン
- TODO一覧表示エリア
- 完了チェックボックス
- 削除ボタン
- エラーメッセージ表示エリア

画面のデザインは既存サイトの構成に合わせる。

**確認コマンド：**

```powershell
npm run dev
```

ブラウザで以下にアクセスする。

```text
http://localhost:3000/todo
```

**期待結果：**

TODO画面が表示され、入力欄やボタンが確認できる。

**失敗時に最初に見る場所：**

EJSファイルの保存場所、`res.render()`の指定、views設定を確認する。

### 工程10：TodoApiと画面操作を実装する

**対象ファイル：**

`public/todo/todo.js`

**作業内容：**

TodoApiクラスを作成し、FetchによるAPI通信をまとめる。

以下のメソッドを実装する。

- `getTodos()`
- `createTodo(title)`
- `updateTodoCompleted(id, completed)`
- `deleteTodo(id)`

画面側では各メソッドを呼び出し、取得したデータを一覧に反映する。

登録・完了状態の変更・削除後は画面を更新する。APIエラーや通信エラーが発生した場合は、利用者に分かるメッセージを表示する。

また、TODOタイトルはHTMLとして直接挿入せず、安全な方法で画面に表示する。

**確認コマンド：**

```powershell
npm run dev
```

ブラウザでTODO画面を開き、開発者ツールのConsoleとNetworkを確認する。

**期待結果：**

FetchによるAPI通信が成功し、TODO一覧の取得・登録・完了状態の変更・削除が画面から操作できる。

**失敗時に最初に見る場所：**

`todo.js`のFetch先URL、JSONの形式、HTML側の要素ID、ブラウザのConsoleとNetworkを確認する。

## 8. ローカル環境での総合確認

### 工程11：4機能と既存機能の動作確認

**対象：**

TODO関連ファイルと既存の`index.ts`

**作業内容：**

ローカル環境で以下を確認する。

1. TODO一覧が表示される。
2. TODOを登録できる。
3. 完了状態を変更できる。
4. TODOを削除できる。
5. TODOが0件でも正常に表示される。
6. 空文字や101文字以上のタイトルが登録されない。
7. 存在しないIDを指定した場合に404が返る。
8. 既存の`/`が表示される。
9. `/api/db-check`が正常に動作する。
10. `/db-sample`が従来どおり動作する。

**確認コマンド：**

```powershell
npm run build
npm run dev
```

**期待結果：**

TODOの4機能が正常に動作し、既存機能にも影響がない。

**失敗時に最初に見る場所：**

ブラウザのConsole、Network、PowerShellのエラー表示、DBのデータを確認する。

## 9. Vercelへの公開

### 工程12：GitHubに変更を保存する

**対象：**

今回追加・変更したすべてのファイル

**作業内容：**

ローカルでの確認が完了したら、GitHubに変更を保存する。

```powershell
git status
git add .
git commit -m "TODOアプリV1を実装"
git push
```

`.env`やAPIキーなどの機密情報が含まれていないことを確認してからプッシュする。

**期待結果：**

変更内容がGitHubに反映され、Vercelのデプロイが開始される。

**失敗時に最初に見る場所：**

`git status`、Gitのエラー表示、`.gitignore`を確認する。

### 工程13：Vercel Preview環境で確認する

**対象：**

VercelのPreview環境

**作業内容：**

GitHubへのプッシュ後、Vercelでデプロイ状況を確認する。

既存のVercelプロジェクトの実行方式とビルド設定を確認し、Expressアプリが正常に起動できることを確認する。

DATABASE_URLは既存の設定を使用し、PreviewとProductionが同じNeon DBを参照することを確認する。

**確認方法：**

Previewの公開URLにアクセスし、TODOの4機能と既存ルートを確認する。

**期待結果：**

Preview環境でTODO画面とAPIが正常に動作する。

**失敗時に最初に見る場所：**

VercelのBuild Logs、Function Logs、環境変数、ビルド設定、既存のExpress起動方式を確認する。

### 工程14：Production環境で最終確認する

**対象：**

VercelのProduction環境

**作業内容：**

Preview環境で問題がないことを確認してからProductionへ反映する。

公開URLにアクセスし、以下を確認する。

- `/`が正常に表示される。
- `/api/db-check`が正常に動作する。
- `/todo`でTODO画面が表示される。
- TODOの一覧・登録・完了状態の変更・削除が正常に動作する。

**期待結果：**

Production環境でもTODOの4機能が正常に動作し、既存機能が維持されている。

**失敗時に最初に見る場所：**

Vercelのデプロイ状況、Function Logs、環境変数、Neon DBへの接続状況を確認する。

## 10. 実装完了の判断基準

以下の条件をすべて満たしたらV1の実装完了とする。

- [ ] TODO一覧を取得できる。
- [ ] TODOを登録できる。
- [ ] 完了状態を変更できる。
- [ ] TODOを削除できる。
- [ ] 入力チェックとエラー処理が正常に動作する。
- [ ] Neon PostgreSQLにデータが保存される。
- [ ] 既存の`/`と`/api/db-check`が動作する。
- [ ] ローカル環境でビルドと動作確認が完了している。
- [ ] Vercel Preview環境で動作確認が完了している。
- [ ] Vercel Production環境で動作確認が完了している。

以上を満たした時点でTODOアプリV1の実装を完了とする。