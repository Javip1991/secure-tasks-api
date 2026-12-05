import { AppError } from '../lib/AppError.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const msg = result.error.issues.map((i) => i.message).join(', ');
    throw new AppError(400, 'VALIDATION_ERROR', msg);
  }
  req.body = result.data;
  next();
};
