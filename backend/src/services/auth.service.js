import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { publicUserSelect } from "../utils/public-user.js";
import { createToken } from "../utils/jwt.js";
import { HttpError } from "../utils/http-error.js";

export async function registerUser(data) {
  const user = await prisma.user.create({ data: { ...data, password: await bcrypt.hash(data.password, 12) }, select: publicUserSelect });
  return { user, token: createToken(user.id) };
}
export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw new HttpError(401, "Credenciales incorrectas");
  const { id, name, email: userEmail } = user;
  const safeUser = { id, name, email: userEmail };
  return { user: safeUser, token: createToken(user.id) };
}
