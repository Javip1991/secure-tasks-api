import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/AppError.js';

const signAccess = (user) =>
  jwt.sign({ sub: user.id, role: user.role, type: 'access' }, env.JWT_SECRET, { expiresIn: '15m' });

const signRefresh = (user) =>
  jwt.sign({ sub: user.id, type: 'refresh' }, env.JWT_SECRET, { expiresIn: '7d' });

export async function register({ email, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new AppError(409, 'EMAIL_TAKEN', 'No se pudo completar el registro');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, passwordHash } });
  return { id: user.id, email: user.email };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales inválidas');
  return { accessToken: signAccess(user), refreshToken: signRefresh(user) };
}

export async function refresh(token) {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.type !== 'refresh') throw new Error('tipo incorrecto');
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new Error('usuario no existe');
    return { accessToken: signAccess(user) };
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token inválido');
  }
}
