import { prisma } from "../config/prisma.js";
import { verifyToken } from "../utils/jwt.js";
import { createMessage } from "../services/message.service.js";

export function configureChatSocket(io) {
  io.use(async (socket, next) => {
    let identity;
    try {
      identity = verifyToken(socket.handshake.auth?.token || "");
    } catch {
      return next(new Error("No autorizado"));
    }

    try {
      const { userId, exp } = identity;
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
      if (!user) return next(new Error("Usuario no encontrado"));
      socket.data.userId = userId;
      socket.data.tokenExpiresAt = exp * 1000;
      next();
    } catch (error) {
      console.error("No se pudo verificar el usuario del socket:", error);
      next(new Error("No se pudo conectar con el chat"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
    const delay = Math.max(0, socket.data.tokenExpiresAt - Date.now());
    const timer = setTimeout(() => socket.disconnect(true), delay);
    timer.unref?.();

    socket.on("message:send", async (data, callback) => {
      const reply = typeof callback === "function" ? callback : () => {};
      try {
        if (Date.now() >= socket.data.tokenExpiresAt) {
          socket.disconnect(true);
          return reply({ ok: false, error: "La sesión expiró" });
        }
        const message = await createMessage(socket.data.userId, data);
        try { await broadcastMessage(io, message); }
        catch (error) { console.error("Falló la emisión del mensaje:", error); }
        reply({ ok: true, message });
      } catch (error) {
        if (error?.status === 403) return reply({ ok: false, error: "No perteneces a esta conversación" });
        if (error?.name === "ZodError") return reply({ ok: false, error: "Datos de mensaje inválidos" });
        console.error("No se pudo enviar el mensaje:", error);
        reply({ ok: false, error: "No se pudo enviar el mensaje" });
      }
    });
    socket.on("disconnect", () => clearTimeout(timer));
  });
}

export async function broadcastMessage(io, message) {
  const participants = await prisma.conversationMember.findMany({
    where: { conversationId: message.conversationId }, select: { userId: true },
  });
  const rooms = participants.map(({ userId }) => `user:${userId}`);
  if (rooms.length) io.to(rooms).emit("message:new", message);
}
