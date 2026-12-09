import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDb, registerAndLogin } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("GET /api/admin/users", () => {
  test("sin token devuelve 401", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });

  test("un usuario normal recibe 403", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const res = await request(app).get("/api/admin/users").set(auth(token));
    expect(res.status).toBe(403);
  });

  test("un ADMIN lista usuarios sin exponer el hash", async () => {
    await registerAndLogin("ana@test.com");
    await registerAndLogin("admin@test.com");
    await prisma.user.update({
      where: { email: "admin@test.com" },
      data: { role: "ADMIN" },
    });
    const admin = await registerAndLogin("admin@test.com"); // nuevo login: el rol va dentro del token

    const res = await request(app)
      .get("/api/admin/users")
      .set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });
});
