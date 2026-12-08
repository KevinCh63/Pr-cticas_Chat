import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith("postgresql://") || value.startsWith("postgres://"), "Debe ser una URL PostgreSQL"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET debe tener al menos 32 caracteres"),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  const details = result.error.issues.map(({ path, message }) => `${path.join(".")}: ${message}`).join("\n - ");
  throw new Error(`Configuración inválida:\n - ${details}`);
}
export const env = result.data;
export default env;
