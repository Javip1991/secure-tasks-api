import fs from "node:fs";
import request from "supertest";
import YAML from "yaml";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

const spec = YAML.parse(
  fs.readFileSync(new URL("../openapi.yaml", import.meta.url), "utf8"),
);

afterAll(() => prisma.$disconnect());

describe("documentación", () => {
  test("/docs sirve Swagger UI", async () => {
    const res = await request(app).get("/docs/");
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/swagger/i);
  });

  test("/openapi.json expone el contrato", async () => {
    const res = await request(app).get("/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
  });

  test("el contrato documenta todos los endpoints", () => {
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining([
        "/health",
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/refresh",
        "/api/auth/logout",
        "/api/tasks",
        "/api/tasks/{id}",
      ]),
    );
  });
});
