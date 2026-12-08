import { prisma } from "../config/prisma.js";
import { requireMembership } from "./conversation.service.js";
import { messageSchema, paginationSchema } from "../validators/schemas.js";
import { HttpError } from "../utils/http-error.js";

const sender = { select: { id: true, name: true, email: true } };
export async function createMessage(userId, input) {
  const data = messageSchema.parse(input);
  await requireMembership(userId, data.conversationId);
  return prisma.message.create({ data: { content: data.content, conversationId: data.conversationId, senderId: userId }, include: { sender } });
}
export async function listMessages(userId, conversationId, query = {}) {
  await requireMembership(userId, conversationId);
  const { limit, before } = paginationSchema.parse(query);
  let cursorMessage;
  if (before) {
    cursorMessage = await prisma.message.findFirst({ where: { id: before, conversationId }, select: { id: true, createdAt: true } });
    if (!cursorMessage) throw new HttpError(400, "El cursor no pertenece a esta conversación");
  }
  const rows = await prisma.message.findMany({
    where: { conversationId, ...(cursorMessage ? { OR: [{ createdAt: { lt: cursorMessage.createdAt } }, { createdAt: cursorMessage.createdAt, id: { lt: cursorMessage.id } }] } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: limit + 1, include: { sender },
  });
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse();
  return { messages: page, nextCursor: hasMore ? rows[limit - 1].id : null };
}
