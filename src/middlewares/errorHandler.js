import { ZodError } from "zod";
import { AppError } from "../lib/AppError.js";
import { logger } from "../lib/logger.js";

export const notFound = (req, res, next) => {
  next(new AppError(404, "NOT_FOUND", "Ruta no encontrada"));
};

// Los 4 parámetros son obligatorios: así Express sabe que es un manejador de errores
export const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message } });
  }
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => i.message).join(", ");
    return res
      .status(400)
      .json({ error: { code: "VALIDATION_ERROR", message } });
  }
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ error: { code: "INVALID_JSON", message: "JSON mal formado" } });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Cuerpo demasiado grande",
      },
    });
  }
  logger.error(err);
  res
    .status(500)
    .json({ error: { code: "INTERNAL", message: "Error interno" } });
};
