
import express, { Request, Response } from 'express';
import path from 'path';
import { pool } from './db'; // DB設定を読み込み
import todoRouter from './src/apps/todo/todoRouter'; // TODO機能を読み込み
import aiRouter from './src/apps/ai/aiRouter'; // AI質問アプリV1
import conversationRouter from './src/apps/ai/v2/conversationRouter'; // AI質問アプリV2

const app = express();
const port: number = 3000;

// ------------------------------
// Expressの基本設定
// ------------------------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // JSON形式のデータを受け取れるようにする
app.use(express.static(path.join(process.cwd(), 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'views'));

// ------------------------------
// ルーティング
// ------------------------------

// 「/」にアクセスされたときの処理
app.get('/', (req: Request, res: Response): void => {
  res.send('テスト！２');
});

// DB接続確認
app.get('/api/db-check', async (_req, res) => {
  try {
    const result = await pool.query('SELECT 1 AS connection_test');
    res.json({
      status: 'ok',
      database: result.rows[0].connection_test === 1 ? 'connected' : 'error',
    });
  } catch (error) {
    console.error('DB接続確認に失敗しました', error);
    res.status(503).json({
      status: 'error',
      database: 'unavailable',
    });
  }
});

// ------------------------------
// TODO機能
// ------------------------------

// TODO画面の表示
app.get('/todo', (_req: Request, res: Response): void => {
  res.render('todo/index');
});

// TODO API
app.use('/api/v1/todos', todoRouter);

// ------------------------------
// AI質問アプリ V1
// ------------------------------

// AIへの質問・履歴取得API
app.use('/api/ai', express.json({ limit: '16kb' }), aiRouter);

// V1画面は public/ai/index.html
// URL: /ai/

// ------------------------------
// AI質問アプリ V2
// ------------------------------

// 会話作成・会話一覧取得API
app.use(
  '/api/ai/v2/conversations',
  express.json({ limit: '16kb' }),
  conversationRouter
);

// V2画面は今後 public/ai/v2/index.html に作成
// URL: /ai/v2/

// ------------------------------
// 商品サンプル機能
// ------------------------------

type Product = {
  id: number;
  name: string;
  price: number;
};

// 商品一覧表示
app.get('/db-sample', async (_req, res) => {
  try {
    const result = await pool.query<Product>(
      'SELECT id, name, price FROM products ORDER BY id'
    );

    res.render('db-sample', {
      products: result.rows,
    });
  } catch (error) {
    console.error('商品一覧の取得に失敗しました', error);
    res.status(503).send('商品一覧を表示できません');
  }
});

// ------------------------------
// 新規登録機能
// ------------------------------

// 新規登録フォーム画面の表示
app.get('/db-sample/new', (_req, res) => {
  res.render('db-new.ejs');
});

// 新規登録データの受け取りとデータベースへの保存
app.post('/db-sample', async (req, res) => {
  const { name, price } = req.body;

  try {
    const maxIdResult = await pool.query(
      'SELECT MAX(id) as max_id FROM products'
    );

    const newId = (maxIdResult.rows[0].max_id || 0) + 1;

    await pool.query(
      'INSERT INTO products (id, name, price) VALUES ($1, $2, $3)',
      [newId, name, price]
    );

    res.redirect('/db-sample');
  } catch (error) {
    console.error('商品の登録に失敗しました', error);
    res.status(500).send('商品の登録に失敗しました');
  }
});

// ------------------------------
// 削除機能
// ------------------------------

// 指定したIDのデータを削除
app.post('/db-sample/:id/delete', async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query(
      'DELETE FROM products WHERE id = $1',
      [id]
    );

    res.redirect('/db-sample');
  } catch (error) {
    console.error('商品の削除に失敗しました', error);
    res.status(500).send('商品の削除に失敗しました');
  }
});

// ------------------------------
// サーバー起動
// ------------------------------

app.listen(port, (): void => {
  console.log(`Server started: http://localhost:${port}`);
});
