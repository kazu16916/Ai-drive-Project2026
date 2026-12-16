
import { pool } from "../../../db";

// AI質問履歴の型
export interface AiHistory {
  id: number;
  prompt: string;
  response: string;
  createdAt: string;
}

// 最新20件の履歴を取得
export async function getAiHistory(): Promise<AiHistory[]> {
  const result = await pool.query(`
    SELECT
      id,
      prompt,
      response_text AS response,
      created_at AS "createdAt"
    FROM ai_qa_logs
    ORDER BY created_at DESC, id DESC
    LIMIT 20
  `);

  return result.rows;
}

// 質問とAI回答を保存
export async function saveAiHistory(
  prompt: string,
  response: string
): Promise<AiHistory> {
  const result = await pool.query(
    `
    INSERT INTO ai_qa_logs (prompt, response_text)
    VALUES ($1, $2)
    RETURNING
      id,
      prompt,
      response_text AS response,
      created_at AS "createdAt"
    `,
    [prompt, response]
  );

  return result.rows[0];
}
