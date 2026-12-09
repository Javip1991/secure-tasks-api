import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const PASSWORD = 'unaClaveLarga123';

export async function resetDb() {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
}

export async function registerAndLogin(email) {
  await request(app).post('/api/auth/register').send({ email, password: PASSWORD });
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return { token: res.body.accessToken, cookies: res.headers['set-cookie'] };
}
