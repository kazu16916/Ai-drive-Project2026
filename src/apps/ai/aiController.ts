
import { Request, Response } from "express";
import { generateAnswer } from "./aiService";
import { getAiHistory, saveAiHistory } from "./aiModel";

// AI質問の受付
export async function askAi(
  req: Request,
  res: Response
): Promise<void> {
  if (process.env.AI_DEMO_ENABLED !== "true") {
    res.status(503).json({
      success: false,
      code: "DEMO_DISABLED",
      message: "現在AI機能は利用できません",
    });
    return;
  }

  const prompt = req.body?.prompt;

  if (typeof prompt !== "string") {
    res.status(400).json({
      success: false,
      message: "質問を文字列で入力してください",
    });
    return;
  }

  const trimmedPrompt = prompt.trim();
  const length = [...trimmedPrompt].length;

  if (length < 1 || length > 2000) {
    res.status(400).json({
      success: false,
      message: "質問は1〜2000文字で入力してください",
    });
    return;
  }

  let answer: string;

  try {
    answer = await generateAnswer(trimmedPrompt);
  } catch (error) {
    console.error("Gemini API error:", error);

    res.status(502).json({
      success: false,
      code: "AI_ERROR",
      message: "AIから回答を取得できませんでした",
    });
    return;
  }

  try {
    const saved = await saveAiHistory(trimmedPrompt, answer);

    res.status(201).json({
      success: true,
      item: saved,
    });
  } catch {
    res.status(500).json({
      success: false,
      code: "DB_ERROR",
      message: "回答を保存できませんでした",
    });
  }
}

// 最新20件の質問履歴を取得
export async function fetchAiHistory(
  _req: Request,
  res: Response
): Promise<void> {
  if (process.env.AI_DEMO_ENABLED !== "true") {
    res.status(503).json({
      success: false,
      code: "DEMO_DISABLED",
      message: "現在AI機能は利用できません",
    });
    return;
  }

  try {
    const items = await getAiHistory();

    res.status(200).json({
      success: true,
      items,
    });
  } catch {
    res.status(500).json({
      success: false,
      code: "DB_ERROR",
      message: "履歴を取得できませんでした",
    });
  }
}
