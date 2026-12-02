
import { Router } from 'express';
import {
  getTodos,
  postTodo,
  patchTodo,
  removeTodo,
} from './todoController';

const todoRouter = Router();

// TODO一覧取得
todoRouter.get('/', getTodos);

// TODO新規登録
todoRouter.post('/', postTodo);

// TODO完了状態の更新
todoRouter.patch('/:id', patchTodo);

// TODO削除
todoRouter.delete('/:id', removeTodo);

export default todoRouter;
