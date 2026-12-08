import { z } from "zod";

const email = z.string().trim().email().transform((value) => value.toLowerCase());
const password = z.string().min(8).refine((value) => Buffer.byteLength(value, "utf8") <= 72, "La contraseña no puede superar 72 bytes");
export const registerSchema = z.object({ name: z.string().trim().min(2).max(100), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1) });
export const conversationSchema = z.object({ title: z.string().trim().max(200).optional(), memberIds: z.array(z.string().uuid()).default([]) });
export const messageSchema = z.object({ conversationId: z.string().uuid(), content: z.string().trim().min(1).max(4000) });
export const uuidSchema = z.string().uuid();
export const paginationSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30), before: z.string().uuid().optional() });
