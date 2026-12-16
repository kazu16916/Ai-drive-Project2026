
import { pool } from "../../../../db";

// 1回分の質問と回答
export interface ConversationTurn {
  id: string;
  conversationId: string;
  prompt: string;
  responseText: string;
  createdAt: string;
}

// 指定した会話の履歴を古い順に取得
export async function getConversationTurns(
  conversationId: string
): Promise<ConversationTurn[]> {
  const result = await pool.query(
    `
    SELECT
      id::text AS id,
      conversation_id::text AS "conversationId",
      prompt,
      response_text AS "responseText",
      created_at AS "createdAt"
    FROM ai_conversation_turns
    WHERE conversation_id = $1
    ORDER BY id ASC
    `,
    [conversationId]
  );

  return result.rows;
}

// 質問とAIの回答を保存
export async function saveConversationTurn(
  conversationId: string,
  prompt: string,
  responseText: string
): Promise<ConversationTurn> {
  const result = await pool.query(
    `
    INSERT INTO ai_conversation_turns
      (conversation_id, prompt, response_text)
    VALUES ($1, $2, $3)
    RETURNING
      id::text AS id,
      conversation_id::text AS "conversationId",
      prompt,
      response_text AS "responseText",
      created_at AS "createdAt"
    `,
    [conversationId, prompt, responseText]
  );

  return result.rows[0];
}
