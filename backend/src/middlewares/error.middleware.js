import { ZodError } from "zod";
import { HttpError } from "../utils/http-error.js";

export function errorMiddleware(error, _req, res, _next) {
  if (error instanceof ZodError) return res.status(400).json({ error: "Entrada inválida", details: error.issues.map(({ path, message }) => ({ path: path.join("."), message })) });
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error?.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });
  if (error?.type === "entity.too.large") return res.status(413).json({ error: "La solicitud supera el tamaño permitido" });
  if (error?.code === "P2002") return res.status(409).json({ error: "El correo ya está registrado" });
  if (error?.code === "P2025") return res.status(404).json({ error: "Recurso no encontrado" });
  console.error("Error interno:", error);
  return res.status(500).json({ error: "Error interno del servidor" });
}
