
import { GoogleGenAI } from "@google/genai";

// Gemini APIを使って回答を生成する
export async function generateAnswer(
  prompt: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    throw new Error("Gemini APIの設定がありません");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 30000,
    },
  });

  const result = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      maxOutputTokens: 1024,
    },
  });

  const answer = result.text?.trim();

  if (!answer) {
    throw new Error("Geminiから回答を取得できませんでした");
  }

  return answer;
}
