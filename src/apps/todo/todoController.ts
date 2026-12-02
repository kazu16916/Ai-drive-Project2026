
import { Request, Response } from 'express';
import {
  findAllTodos,
  createTodo,
  updateTodoCompleted,
  deleteTodo,
} from './todoModel';

// TODO一覧を取得
export async function getTodos(_req: Request, res: Response): Promise<void> {
  try {
    const todos = await findAllTodos();
    res.status(200).json({ data: todos });
  } catch (error) {
    console.error('TODO一覧の取得に失敗しました', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'TODO一覧を取得できませんでした',
      },
    });
  }
}

// TODOを新規登録
export async function postTodo(req: Request, res: Response): Promise<void> {
  try {
    const title = typeof req.body?.title === 'string'
      ? req.body.title.trim()
      : '';

    if (title.length === 0 || title.length > 100) {
      res.status(422).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'タイトルは1文字以上100文字以内で入力してください',
        },
      });
      return;
    }

    const todo = await createTodo(title);
    res.status(201).json({ data: todo });
  } catch (error) {
    console.error('TODOの登録に失敗しました', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'TODOを登録できませんでした',
      },
    });
  }
}

// TODOの完了状態を更新
export async function patchTodo(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const completed = req.body?.completed;

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'IDが正しくありません',
        },
      });
      return;
    }

    if (typeof completed !== 'boolean') {
      res.status(422).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: '完了状態が正しくありません',
        },
      });
      return;
    }

    const todo = await updateTodoCompleted(id, completed);

    if (!todo) {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定されたTODOが見つかりません',
        },
      });
      return;
    }

    res.status(200).json({ data: todo });
  } catch (error) {
    console.error('TODOの更新に失敗しました', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'TODOを更新できませんでした',
      },
    });
  }
}

// TODOを削除
export async function removeTodo(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'IDが正しくありません',
        },
      });
      return;
    }

    const deleted = await deleteTodo(id);

    if (!deleted) {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: '指定されたTODOが見つかりません',
        },
      });
      return;
    }

    res.status(204).send();
  } catch (error) {
    console.error('TODOの削除に失敗しました', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'TODOを削除できませんでした',
      },
    });
  }
}
