import { listUsers } from "../services/user.service.js";

export async function getUsers(req, res) {
  const raw = req.query.limit === undefined ? 50 : Number(req.query.limit);
  if (!Number.isInteger(raw) || raw < 1 || raw > 100) return res.status(400).json({ error: "limit debe estar entre 1 y 100" });
  res.json({ users: await listUsers(req.userId, raw) });
}
