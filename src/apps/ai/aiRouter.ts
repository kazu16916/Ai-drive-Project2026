
import { Router } from "express";
import { askAi, fetchAiHistory } from "./aiController";

const aiRouter = Router();

// AIへの質問
aiRouter.post("/ask", askAi);

// 質問履歴の取得
aiRouter.get("/history", fetchAiHistory);

export default aiRouter;
