import { verifyToken } from "../utils/jwt.js";
import { HttpError } from "../utils/http-error.js";

export function authMiddleware(req, _res, next) {
  try {
    const header = req.get("authorization") || "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) throw new Error("Token ausente");
    req.userId = verifyToken(match[1]).userId;
    next();
  } catch { next(new HttpError(401, "Token ausente o inválido")); }
}
