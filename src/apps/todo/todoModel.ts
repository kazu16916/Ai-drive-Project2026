
import { pool } from '../../../db';

export type Todo = {
  id: number;
  title: string;
  completed: boolean;
};

// TODO一覧を取得
export async function findAllTodos(): Promise<Todo[]> {
  const result = await pool.query<Todo>(
    'SELECT id, title, completed FROM todo_tasks ORDER BY id ASC'
  );

  return result.rows;
}

// TODOを新規登録
export async function createTodo(title: string): Promise<Todo> {
  const result = await pool.query<Todo>(
    'INSERT INTO todo_tasks (title) VALUES ($1) RETURNING id, title, completed',
    [title]
  );

  return result.rows[0];
}

// TODOの完了状態を更新
export async function updateTodoCompleted(
  id: number,
  completed: boolean
): Promise<Todo | null> {
  const result = await pool.query<Todo>(
    'UPDATE todo_tasks SET completed = $1 WHERE id = $2 RETURNING id, title, completed',
    [completed, id]
  );

  return result.rows[0] ?? null;
}

// TODOを削除
export async function deleteTodo(id: number): Promise<boolean> {
  const result = await pool.query(
    'DELETE FROM todo_tasks WHERE id = $1',
    [id]
  );

  return (result.rowCount ?? 0) > 0;
}
