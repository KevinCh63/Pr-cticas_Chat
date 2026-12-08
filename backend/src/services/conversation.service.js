import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { uuidSchema } from "../validators/schemas.js";

export async function createConversation(userId, { title, memberIds }) {
  const ids = [...new Set([userId, ...memberIds])];
  if (ids.length < 2) throw new HttpError(400, "La conversación requiere al menos dos usuarios distintos");
  const count = await prisma.user.count({ where: { id: { in: ids } } });
  if (count !== ids.length) throw new HttpError(400, "Uno o más usuarios no existen");
  return prisma.conversation.create({ data: { title: title || null, members: { create: ids.map((id) => ({ userId: id })) } }, include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } } });
}
export async function requireMembership(userId, conversationId) {
  const id = uuidSchema.parse(conversationId);
  const member = await prisma.conversationMember.findUnique({ where: { userId_conversationId: { userId, conversationId: id } } });
  if (!member) throw new HttpError(403, "No perteneces a esta conversación");
}
export function listConversations(userId) {
  return prisma.conversation.findMany({ where: { members: { some: { userId } } }, include: { members: { include: { user: { select: { id: true, name: true, email: true } } } }, messages: { orderBy: { createdAt: "desc" }, take: 1 } }, orderBy: { createdAt: "desc" } });
}
