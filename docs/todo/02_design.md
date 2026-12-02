# TODOアプリ V1 設計書

## 1. 作るものとファイルの役割

既存のExpress＋TypeScript＋EJSサイトにTODO機能を追加する。画面はEJSで作成し、ブラウザ側のJavaScriptからFetchを使ってREST APIを呼び出す。DBには既存のNeon PostgreSQL接続を使用する。

ファイル構成は授業資料に合わせて以下を基本とする。

```text
プロジェクト直下/
├── index.ts
├── db.ts
├── package.json
├── tsconfig.json
├── public/
│   └── todo/
│       └── todo.js
├── views/
│   └── todo/
│       └── index.ejs
├── src/
│   └── apps/
│       └── todo/
│           ├── todoRouter.ts
│           ├── todoController.ts
│           └── todoModel.ts
├── docs/
│   └── todo/
│       ├── 01_requirements.md
│       ├── 02_design.md
│       ├── 03_implementation_plan.md
│       └── 04_test_results.md
└── sql/
    └── todo/
        └── 020_create_todo_tasks.sql
```

各ファイルの役割は以下のとおり。

- `index.ts`：既存のExpressアプリにTODO画面のルートとtodoRouterを登録する。
- `db.ts`：既存のDATABASE_URLを使用してDBに接続する。基本的に変更しない。
- `todoRouter.ts`：APIのURLとHTTPメソッドを定義する。
- `todoController.ts`：リクエストの受け取り、入力チェック、レスポンスの返却を行う。
- `todoModel.ts`：PostgreSQLへのデータ取得・登録・更新・削除を行う。
- `index.ejs`：TODO画面のHTMLを作成する。
- `todo.js`：Fetchを使ってAPIを呼び出し、画面を更新する。
- `020_create_todo_tasks.sql`：TODO用テーブルを作成するSQLを保存する。

実際のファイル配置や既存コードとの接続方法は、実装前に確認する。

## 2. リクエストはどこを通るか

画面からAPIを利用するときの処理の流れは以下のとおり。

```text
ブラウザ
  ↓
/todo
  ↓
index.ejs
  ↓
todo.js
  ↓ Fetch
todoRouter.ts
  ↓
todoController.ts
  ↓
todoModel.ts
  ↓
db.ts
  ↓
Neon PostgreSQL
```

ブラウザからFetchでAPIにリクエストを送信する。RouterがURLとHTTPメソッドに応じてControllerを呼び出し、Controllerが入力内容を確認する。ModelがDBに対してSQLを実行し、取得・変更したデータをControllerに返す。最後にControllerがHTTPステータスとJSONを返し、画面側のJavaScriptが表示を更新する。

`index.ts`では既存のルートを残したまま、TODO画面とtodoRouterを追加する。APIの共通パスは`/api/v1/todos`とする。

## 3. DBの設計

TODO用のテーブル名は`todo_tasks`とする。Neon PostgreSQLに作成し、既存の`db.ts`から接続する。

| DBカラム名 | データ型 | 制約・役割 |
|---|---|---|
| id | SERIAL | 主キー、自動採番 |
| title | VARCHAR(100) | NOT NULL、TODOのタイトル |
| completed | BOOLEAN | NOT NULL、初期値FALSE |

画面やAPIで使用するJSONのキーはcamelCase、DBのカラム名はsnake_caseに統一する。

例えば、DBの`completed`はAPIでも`completed`として扱い、DBのカラム名とJSONのキーを対応させる。

SQLは`sql/todo/020_create_todo_tasks.sql`に保存する。SQLファイルをGitHubに保存する作業と、NeonのSQL Editorで実際に実行する作業は分ける。

## 4. APIの共通ルール

APIの共通URLは`/api/v1/todos`とする。

| HTTPメソッド | URL | 処理 |
|---|---|---|
| GET | /api/v1/todos | TODO一覧取得 |
| POST | /api/v1/todos | TODO登録 |
| PATCH | /api/v1/todos/:id | 完了状態の部分更新 |
| DELETE | /api/v1/todos/:id | TODO削除 |

IDは1以上の整数とする。titleは前後の空白を除去した後、1〜100文字とする。completedはboolean型とする。

成功時のJSONは`data`を使用する。

一覧取得の例：

```json
{
  "data": [
    {
      "id": 1,
      "title": "買い物",
      "completed": false
    }
  ]
}
```

登録・更新の例：

```json
{
  "data": {
    "id": 1,
    "title": "買い物",
    "completed": false
  }
}
```

削除成功時はHTTP 204を返し、本文は空にする。

エラー時は以下の共通形式を使用する。

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容が正しくありません"
  }
}
```

HTTPステータスは400、422、404、500、503を使用し、詳細な条件は「7. エラーはどこで処理するか」に記載する。

## 5. APIの機能設計

### 5.1 REQ-01 TODO一覧を取得する

**操作：** TODO画面を開いたときに一覧を取得する。

**API：** GET `/api/v1/todos`

**入力：** なし。

**DB処理：** `todo_tasks`テーブルからTODOをすべて取得する。IDの昇順で並べる。

**成功時：** HTTP 200を返し、取得したTODOを`data`配列に入れる。0件の場合は`data: []`を返す。

**エラー：** DB接続エラーは503、予期しないエラーは500。

**TodoApiメソッド：** `getTodos()`

**受け入れ条件：** 登録済みのTODOがすべて表示され、0件の場合は「TODOがありません」と表示されること。

**確認方法：** データが複数ある場合と0件の場合の両方で、画面とAPIレスポンスを確認する。

### 5.2 REQ-02 TODOを登録する

**操作：** タイトル入力欄に内容を入力し、登録ボタンを押す。

**API：** POST `/api/v1/todos`

**入力例：**

```json
{
  "title": "買い物"
}
```

**DB処理：** titleを前後の空白を除去してから`todo_tasks`テーブルにINSERTする。completedは初期値FALSEとする。

**成功時：** HTTP 201を返し、登録したTODOを`data`に入れる。

**エラー：** リクエスト形式の不正は400、titleの入力条件違反は422、DB接続エラーは503、予期しないエラーは500。

**TodoApiメソッド：** `createTodo(title)`

**受け入れ条件：** 1〜100文字のタイトルで登録でき、登録したTODOが画面に追加されること。空文字や101文字以上は登録されないこと。

**確認方法：** 正常なタイトル、空文字、101文字のタイトルを入力し、登録結果とHTTPステータスを確認する。

### 5.3 REQ-03 完了状態を変える

**操作：** TODOのチェックボックスをクリックする。

**API：** PATCH `/api/v1/todos/:id`

**入力例：**

```json
{
  "completed": true
}
```

**DB処理：** 指定したIDのcompletedだけをUPDATEする。titleなどの他の項目は変更しない。

**成功時：** HTTP 200を返し、更新後のTODOを`data`に入れる。

**エラー：** IDやリクエスト形式の不正は400、completedの値が不正な場合は422、対象IDが存在しない場合は404、DB接続エラーは503、予期しないエラーは500。

**TodoApiメソッド：** `updateTodoCompleted(id, completed)`

**受け入れ条件：** 未完了から完了、完了から未完了に変更でき、画面とDBの状態が一致すること。

**確認方法：** チェックボックスを操作し、更新後の表示とDBのcompletedの値を確認する。

### 5.4 REQ-04 TODOを削除する

**操作：** 削除したいTODOの削除ボタンを押す。

**API：** DELETE `/api/v1/todos/:id`

**入力：** URLに削除対象のIDを指定する。

**DB処理：** 指定したIDのレコードをDELETEする。

**成功時：** HTTP 204を返し、レスポンス本文は空にする。画面からも対象のTODOを取り除く。

**エラー：** IDの形式が不正な場合は400、対象IDが存在しない場合は404、DB接続エラーは503、予期しないエラーは500。

**TodoApiメソッド：** `deleteTodo(id)`

**受け入れ条件：** 指定したTODOだけが削除され、画面とDBの両方から対象データがなくなること。

**確認方法：** TODOを削除し、画面とDBの両方で削除されたことを確認する。また、存在しないIDを指定した場合に404が返ることを確認する。

## 6. 画面とTodoApiの設計

TODO画面は`/todo`で表示する。EJSでタイトル入力欄、登録ボタン、TODO一覧、完了チェックボックス、削除ボタンを用意する。

ブラウザ側のJavaScriptは`public/todo/todo.js`に配置し、Fetchを使ってAPIを操作する。

TodoApiクラスを作成し、API通信の処理をまとめる。画面側の処理とAPI通信を分けることで、コードを整理しやすくする。

| TodoApiメソッド | HTTPメソッド | URL | 役割 |
|---|---|---|---|
| getTodos() | GET | /api/v1/todos | 一覧取得 |
| createTodo(title) | POST | /api/v1/todos | 登録 |
| updateTodoCompleted(id, completed) | PATCH | /api/v1/todos/:id | 完了状態の更新 |
| deleteTodo(id) | DELETE | /api/v1/todos/:id | 削除 |

画面側ではTodoApiの各メソッドを呼び出し、取得したデータをHTMLに反映する。APIエラーが発生した場合は、利用者に分かるメッセージを画面に表示する。

## 7. エラーはどこで処理するか

エラーの種類に応じて処理する場所を分ける。

- Router：URLとHTTPメソッドを振り分ける。
- Controller：入力内容の確認、IDの検証、HTTPステータスとエラーJSONの返却を行う。
- Model：DB操作で発生したエラーを呼び出し元に返す。
- ブラウザ側JavaScript：Fetchの通信失敗やAPIから返されたエラーを受け取り、画面にメッセージを表示する。

エラーのHTTPステータスは以下のとおり。

| ステータス | エラー内容 | 主な処理 |
|---|---|---|
| 400 | IDやJSON形式、リクエスト形式が不正 | Controller |
| 422 | titleやcompletedの入力条件違反 | Controller |
| 404 | 指定されたTODOが存在しない | Controller・Model |
| 500 | 予期しないサーバー内部エラー | Controller |
| 503 | DB接続エラー | Controller・Model |

エラー時は共通のJSON形式で返し、DBの接続文字列や内部の詳細なエラー情報は公開しない。

## 8. 実装への注意事項

既存の`index.ts`、`db.ts`、`package.json`、`tsconfig.json`の構成を確認し、既存機能を壊さないように追加する。

`index.ts`への変更は最低限にし、既存の`/`と`/api/db-check`を残す。TODO画面の`/todo`と、APIの`/api/v1/todos`を追加する。

APIでJSONを受け取るために必要なExpressの設定を確認する。既存の`express.urlencoded()`は維持する。

DB接続には既存の`db.ts`の`pool`と`DATABASE_URL`を使用し、新しい接続処理を重複して作らない。

PreviewとProductionは同じNeon DBを使用するため、個人情報を登録せず、架空のデータだけでテストする。

認証、優先度、絞り込み、タイトル更新はV1では実装しない。

各機能を実装したら、ローカル環境、Preview環境、Production環境の順に動作確認を行う。

実際のファイル配置やVercelでの起動方法など、既存構成から確定できない部分は実装前に確認する。