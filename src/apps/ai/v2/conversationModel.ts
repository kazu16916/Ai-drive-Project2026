
import { pool } from "../../../../db";

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
}

// 会話一覧を新しい順に取得
export async function getConversations(): Promise<Conversation[]> {
  const result = await pool.query(`
    SELECT
      id::text AS id,
      title,
      created_at AS "createdAt"
    FROM ai_conversations
    ORDER BY created_at DESC, id DESC
  `);

  return result.rows;
}

// 新しい会話を作成
export async function createConversation(
  title: string
): Promise<Conversation> {
  const result = await pool.query(
    `
    INSERT INTO ai_conversations (title)
    VALUES ($1)
    RETURNING
      id::text AS id,
      title,
      created_at AS "createdAt"
    `,
    [title]
  );

  return result.rows[0];
}

// 指定した会話が存在するか確認
export async function conversationExists(
  conversationId: string
): Promise<boolean> {
  const result = await pool.query(
    `
    SELECT 1
    FROM ai_conversations
    WHERE id = $1
    `,
    [conversationId]
  );

  return result.rowCount !== null && result.rowCount > 0;
}
