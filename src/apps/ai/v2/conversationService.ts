
import { GoogleGenAI } from "@google/genai";
import { getConversationTurns } from "./conversationTurnModel";

// 過去の会話を踏まえてAIに質問する
export async function askConversationAI(
  conversationId: string,
  prompt: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    throw new Error("Geminiの環境変数が設定されていません");
  }

  const ai = new GoogleGenAI({ apiKey });

  // 過去の会話履歴を取得
  const turns = await getConversationTurns(conversationId);

  // 直近20件の履歴をAIに渡す
  const recentTurns = turns.slice(-20);

  const contents = recentTurns.flatMap((turn) => [
    {
      role: "user",
      parts: [{ text: turn.prompt }],
    },
    {
      role: "model",
      parts: [{ text: turn.responseText }],
    },
  ]);

  // 今回の質問を最後に追加
  contents.push({
    role: "user",
    parts: [{ text: prompt }],
  });

  // Geminiに質問
  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      maxOutputTokens: 1024,
    },
  });

  const answer = response.text?.trim();

  if (!answer) {
    throw new Error("AIから回答を取得できませんでした");
  }

  return answer;
}
