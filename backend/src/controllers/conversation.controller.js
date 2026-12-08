import { conversationSchema, uuidSchema } from "../validators/schemas.js";
import { createConversation, listConversations } from "../services/conversation.service.js";
import { createMessage, listMessages } from "../services/message.service.js";
import { broadcastMessage } from "../sockets/chat.socket.js";

export async function postConversation(req, res) {
  const input = conversationSchema.parse(req.body);
  res.status(201).json({ conversation: await createConversation(req.userId, input) });
}
export async function getConversations(req, res) { res.json({ conversations: await listConversations(req.userId) }); }
export async function getMessages(req, res) {
  const id = uuidSchema.parse(req.params.id);
  res.json(await listMessages(req.userId, id, req.query));
}
export async function postMessage(req, res) {
  const id = uuidSchema.parse(req.params.id);
  const message = await createMessage(req.userId, { ...req.body, conversationId: id });
  const io = req.app.get("io");
  if (io) {
    try {
      await broadcastMessage(io, message);
    } catch (error) {
      console.error("Falló la emisión del mensaje:", error);
    }
  }
  res.status(201).json({ message });
}
