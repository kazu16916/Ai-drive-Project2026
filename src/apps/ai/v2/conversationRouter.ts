
import { Router } from "express";

import {
  listConversations,
  addConversation,
} from "./conversationController";

import {
  listConversationTurns,
  addConversationTurn,
} from "./conversationTurnController";

const conversationRouter = Router();

// ------------------------------
// 会話管理
// ------------------------------

// 会話一覧を取得
// GET /api/ai/v2/conversations
conversationRouter.get("/", listConversations);

// 新しい会話を作成
// POST /api/ai/v2/conversations
conversationRouter.post("/", addConversation);

// ------------------------------
// AIとの会話
// ------------------------------

// 指定した会話の履歴を取得
// GET /api/ai/v2/conversations/:id/turns
conversationRouter.get(
  "/:id/turns",
  listConversationTurns
);

// 過去の履歴を踏まえてAIに質問
// POST /api/ai/v2/conversations/:id/turns
conversationRouter.post(
  "/:id/turns",
  addConversationTurn
);

export default conversationRouter;
