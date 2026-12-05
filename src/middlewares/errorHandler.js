import { AppError } from '../lib/AppError.js';
import { logger } from '../lib/logger.js';

export const notFound = (req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Ruta no encontrada'));
};

// Los 4 parámetros son obligatorios: así Express sabe que es un manejador de errores
export const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  logger.error(err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Error interno' } });
};
