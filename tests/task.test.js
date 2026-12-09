import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { resetDb, registerAndLogin } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("acceso sin autenticación", () => {
  test("GET /api/tasks sin token devuelve 401", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(401);
  });

  test("con un token inválido devuelve 401", async () => {
    const res = await request(app).get("/api/tasks").set(auth("token-falso"));
    expect(res.status).toBe(401);
  });
});

describe("CRUD de tareas", () => {
  test("crea y lista las tareas propias", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const created = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Mi tarea" });
    expect(created.status).toBe(201);
    expect(created.body.done).toBe(false);

    const list = await request(app).get("/api/tasks").set(auth(token));
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].title).toBe("Mi tarea");
  });

  test("actualiza una tarea", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const { body } = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Tarea" });
    const res = await request(app)
      .patch(`/api/tasks/${body.id}`)
      .set(auth(token))
      .send({ done: true });
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(true);
  });

  test("borra una tarea", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const { body } = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Tarea" });
    const res = await request(app)
      .delete(`/api/tasks/${body.id}`)
      .set(auth(token));
    expect(res.status).toBe(204);
    const list = await request(app).get("/api/tasks").set(auth(token));
    expect(list.body.total).toBe(0);
  });

  test("pagina los resultados", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    for (const title of ["uno", "dos", "tres"]) {
      await request(app).post("/api/tasks").set(auth(token)).send({ title });
    }
    const res = await request(app)
      .get("/api/tasks?page=2&limit=2")
      .set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.total).toBe(3);
  });
});

describe("validación", () => {
  test("título vacío devuelve 400", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const res = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "" });
    expect(res.status).toBe(400);
  });

  test("paginación inválida devuelve 400", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const res = await request(app).get("/api/tasks?page=abc").set(auth(token));
    expect(res.status).toBe(400);
  });

  test("PATCH sin campos devuelve 400", async () => {
    const { token } = await registerAndLogin("ana@test.com");
    const { body } = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Tarea" });
    const res = await request(app)
      .patch(`/api/tasks/${body.id}`)
      .set(auth(token))
      .send({});
    expect(res.status).toBe(400);
  });
});

describe("aislamiento entre usuarios (IDOR)", () => {
  test("un usuario no ve las tareas de otro", async () => {
    const ana = await registerAndLogin("ana@test.com");
    const luis = await registerAndLogin("luis@test.com");
    await request(app)
      .post("/api/tasks")
      .set(auth(ana.token))
      .send({ title: "De Ana" });
    const res = await request(app).get("/api/tasks").set(auth(luis.token));
    expect(res.body.total).toBe(0);
  });

  test("editar la tarea de otro devuelve 404 y no la modifica", async () => {
    const ana = await registerAndLogin("ana@test.com");
    const luis = await registerAndLogin("luis@test.com");
    const { body } = await request(app)
      .post("/api/tasks")
      .set(auth(ana.token))
      .send({ title: "De Ana" });

    const res = await request(app)
      .patch(`/api/tasks/${body.id}`)
      .set(auth(luis.token))
      .send({ done: true });
    expect(res.status).toBe(404);

    const task = await prisma.task.findUnique({ where: { id: body.id } });
    expect(task.done).toBe(false);
  });

  test("borrar la tarea de otro devuelve 404 y no la borra", async () => {
    const ana = await registerAndLogin("ana@test.com");
    const luis = await registerAndLogin("luis@test.com");
    const { body } = await request(app)
      .post("/api/tasks")
      .set(auth(ana.token))
      .send({ title: "De Ana" });

    const res = await request(app)
      .delete(`/api/tasks/${body.id}`)
      .set(auth(luis.token));
    expect(res.status).toBe(404);
    expect(await prisma.task.count()).toBe(1);
  });

  test("ignora un ownerId enviado en el cuerpo", async () => {
    const ana = await registerAndLogin("ana@test.com");
    const luis = await registerAndLogin("luis@test.com");
    const luisUser = await prisma.user.findUnique({
      where: { email: "luis@test.com" },
    });

    const res = await request(app)
      .post("/api/tasks")
      .set(auth(ana.token))
      .send({ title: "Intento", ownerId: luisUser.id });
    expect(res.status).toBe(201);

    const lista = await request(app).get("/api/tasks").set(auth(luis.token));
    expect(lista.body.total).toBe(0);
  });

  test("un ADMIN ve las tareas de todos", async () => {
    const ana = await registerAndLogin("ana@test.com");
    await request(app)
      .post("/api/tasks")
      .set(auth(ana.token))
      .send({ title: "De Ana" });

    await registerAndLogin("admin@test.com");
    await prisma.user.update({
      where: { email: "admin@test.com" },
      data: { role: "ADMIN" },
    });
    const admin = await registerAndLogin("admin@test.com"); // nuevo login: el rol va dentro del token

    const res = await request(app).get("/api/tasks").set(auth(admin.token));
    expect(res.body.total).toBe(1);
  });
});
