
import { Request, Response } from "express";
import {
  getConversations,
  createConversation,
} from "./conversationModel";

// V2の利用可否を確認
function isV2Enabled(): boolean {
  return process.env.AI_V2_ENABLED === "true";
}

// 会話一覧を取得
export async function listConversations(
  _req: Request,
  res: Response
): Promise<void> {
  if (!isV2Enabled()) {
    res.status(503).json({
      success: false,
      message: "V2のAI機能は現在利用できません",
    });
    return;
  }

  try {
    const items = await getConversations();

    res.status(200).json({
      success: true,
      items,
    });
  } catch (error) {
    console.error("会話一覧取得エラー:", error);

    res.status(500).json({
      success: false,
      message: "会話一覧を取得できませんでした",
    });
  }
}

// 新しい会話を作成
export async function addConversation(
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

  const title = req.body?.title;

  if (typeof title !== "string") {
    res.status(400).json({
      success: false,
      message: "会話名を入力してください",
    });
    return;
  }

  const trimmedTitle = title.trim();
  const length = [...trimmedTitle].length;

  if (length < 1 || length > 50) {
    res.status(400).json({
      success: false,
      message: "会話名は1〜50文字で入力してください",
    });
    return;
  }

  try {
    const item = await createConversation(trimmedTitle);

    res.status(201).json({
      success: true,
      item,
    });
  } catch (error) {
    console.error("会話作成エラー:", error);

    res.status(500).json({
      success: false,
      message: "会話を作成できませんでした",
    });
  }
}
