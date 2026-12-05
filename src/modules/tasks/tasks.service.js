import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/AppError.js";

// ADMIN ve todo; un usuario normal solo ve lo suyo
const scope = (user) => (user.role === "ADMIN" ? {} : { ownerId: user.id });

export async function list(user, { page, limit }) {
  const where = scope(user);
  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.task.count({ where }),
  ]);
  return { items, total, page, limit };
}

export function create(user, data) {
  return prisma.task.create({ data: { title: data.title, ownerId: user.id } });
}

async function findAccessible(user, id) {
  const task = await prisma.task.findFirst({ where: { id, ...scope(user) } });
  if (!task) throw new AppError(404, "NOT_FOUND", "Tarea no encontrada");
  return task;
}

export async function update(user, id, data) {
  await findAccessible(user, id);
  return prisma.task.update({ where: { id }, data });
}

export async function remove(user, id) {
  await findAccessible(user, id);
  await prisma.task.delete({ where: { id } });
}
