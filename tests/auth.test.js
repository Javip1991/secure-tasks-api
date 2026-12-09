import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { PASSWORD, resetDb, registerAndLogin } from "./helpers.js";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("POST /api/auth/register", () => {
  test("crea el usuario y no devuelve el hash", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe("ana@test.com");
    expect(res.body.passwordHash).toBeUndefined();
  });

  test("guarda un hash, no la contraseña en claro", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    const user = await prisma.user.findUnique({
      where: { email: "ana@test.com" },
    });
    expect(user.passwordHash).not.toBe(PASSWORD);
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  test("rechaza una contraseña corta con 400", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("rechaza un email repetido con 409", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  test("devuelve accessToken y cookie httpOnly", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@test.com", password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeUndefined();
    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/refreshToken=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
  });

  test("rechaza una contraseña incorrecta con 401", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@test.com", password: "incorrecta" });
    expect(res.status).toBe(401);
  });

  test("da el mismo error si el email no existe (no revela usuarios)", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });
    const wrongPass = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@test.com", password: "incorrecta" });
    const noUser = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@test.com", password: "incorrecta" });
    expect(noUser.status).toBe(401);
    expect(noUser.body).toEqual(wrongPass.body);
  });
});

describe("POST /api/auth/refresh y logout", () => {
  test("con cookie válida devuelve un nuevo accessToken", async () => {
    const { cookies } = await registerAndLogin("ana@test.com");
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookies);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  test("sin cookie devuelve 401", async () => {
    const res = await request(app).post("/api/auth/refresh");
    expect(res.status).toBe(401);
  });

  test("un accessToken no sirve como refresh token", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `refreshToken=${token}`);
    expect(res.status).toBe(401);
  });

  test("logout devuelve 204", async () => {
    const res = await request(app).post("/api/auth/logout");
    expect(res.status).toBe(204);
  });
});
