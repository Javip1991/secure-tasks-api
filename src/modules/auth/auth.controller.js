import * as service from './auth.service.js';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/AppError.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const register = async (req, res) => {
  const user = await service.register(req.body);
  res.status(201).json(user);
};

export const login = async (req, res) => {
  const { accessToken, refreshToken } = await service.login(req.body);
  res.cookie('refreshToken', refreshToken, cookieOptions);
  res.json({ accessToken });
};

export const refresh = async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new AppError(401, 'UNAUTHORIZED', 'Falta el refresh token');
  res.json(await service.refresh(token));
};

export const logout = (req, res) => {
  res.clearCookie('refreshToken', cookieOptions);
  res.status(204).end();
};
