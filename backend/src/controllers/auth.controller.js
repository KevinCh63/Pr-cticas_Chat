import { registerSchema, loginSchema } from "../validators/schemas.js";
import { registerUser, loginUser } from "../services/auth.service.js";

export async function register(req, res) { const data = registerSchema.parse(req.body); res.status(201).json(await registerUser(data)); }
export async function login(req, res) { const data = loginSchema.parse(req.body); res.json(await loginUser(data)); }
