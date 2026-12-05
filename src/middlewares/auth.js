import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../lib/AppError.js';

export const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token requerido');
  }
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET);
    if (payload.type !== 'access') throw new Error('tipo incorrecto');
    req.user = { id: payload.sub, role: payload.role };
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Token inválido o caducado');
  }
  next();
};

export const requireRole = (role) => (req, res, next) => {
  if (req.user?.role !== role) throw new AppError(403, 'FORBIDDEN', 'Sin permisos');
  next();
};
