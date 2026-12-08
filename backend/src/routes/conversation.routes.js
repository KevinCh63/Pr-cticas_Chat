import { Router } from "express";
import { getConversations, getMessages, postConversation, postMessage } from "../controllers/conversation.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
const router = Router();
router.use(authMiddleware);
router.route("/").get(getConversations).post(postConversation);
router.route("/:id/messages").get(getMessages).post(postMessage);
export default router;
