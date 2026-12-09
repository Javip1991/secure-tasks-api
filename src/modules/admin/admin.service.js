import { prisma } from "../../lib/prisma.js";

export async function listUsers() {
  // `select` es una lista blanca: el hash de la contraseña nunca sale de la base de datos
  const items = await prisma.user.findMany({
    select: { id: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return { items, total: items.length };
}
