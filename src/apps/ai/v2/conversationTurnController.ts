
import { Request, Response } from "express";
import { conversationExists } from "./conversationModel";
import {
  getConversationTurns,
  saveConversationTurn,
} from "./conversationTurnModel";
import { askConversationAI } from "./conversationService";

// V2の利用可否を確認
function isV2Enabled(): boolean {
  return process.env.AI_V2_ENABLED === "true";
}

// 会話IDが正しい形式か確認
function isValidConversationId(id: string): boolean {
  return /^[1-9]\d*$/.test(id);
}

// 会話履歴を取得
export async function listConversationTurns(
  req: Request,
  res: Response
): Promise<void> {
  if (!isV2Enabled()) {
    res.status(503).json({
      success: false,
      message: "V2のAI機能は現在利用できません",
    });
    return;
  }

  const conversationId = String(req.params.id);

  if (!isValidConversationId(conversationId)) {
    res.status(400).json({
      success: false,
      message: "会話IDが正しくありません",
    });
    return;
  }

  try {
    const exists = await conversationExists(conversationId);

    if (!exists) {
      res.status(404).json({
        success: false,
        message: "会話が見つかりません",
      });
      return;
    }

    const items = await getConversationTurns(conversationId);

    res.status(200).json({
      success: true,
      items,
    });
  } catch (error) {
    console.error("会話履歴取得エラー:", error);

    res.status(500).json({
      success: false,
      message: "会話履歴を取得できませんでした",
    });
  }
}

// AIに質問して回答を保存
export async function addConversationTurn(
  req: Request,
  res: Response
): Promise<void> {
  if (!isV2Enabled()) {
    res.status(503).json({
      success: false,
      message: "V2のAI機能は現在利用できません",
    });
    return;
  }

  const conversationId = String(req.params.id);
  const prompt = req.body?.prompt;

  if (!isValidConversationId(conversationId)) {
    res.status(400).json({
      success: false,
      message: "会話IDが正しくありません",
    });
    return;
  }

  if (typeof prompt !== "string") {
    res.status(400).json({
      success: false,
      message: "質問を入力してください",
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

  try {
    const exists = await conversationExists(conversationId);

    if (!exists) {
      res.status(404).json({
        success: false,
        message: "会話が見つかりません",
      });
      return;
    }
  } catch (error) {
    console.error("会話確認エラー:", error);

    res.status(500).json({
      success: false,
      message: "会話を確認できませんでした",
    });
    return;
  }

  let answer: string;

  try {
    // 過去の履歴を踏まえてGeminiに質問
    answer = await askConversationAI(
      conversationId,
      trimmedPrompt
    );
  } catch (error) {
    console.error("Gemini APIエラー:", error);

    res.status(502).json({
      success: false,
      message: "AIから回答を取得できませんでした",
    });
    return;
  }

  try {
    // 質問と回答をNeonに保存
    const item = await saveConversationTurn(
      conversationId,
      trimmedPrompt,
      answer
    );

    res.status(201).json({
      success: true,
      item,
    });
  } catch (error) {
    console.error("会話保存エラー:", error);

    res.status(500).json({
      success: false,
      message: "AIの回答を保存できませんでした",
    });
  }
}
