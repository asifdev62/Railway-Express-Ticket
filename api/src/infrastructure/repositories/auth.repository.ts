import { prisma } from "@repo/db";
import type { Role } from "@repo/shared";

import { NotFoundError } from "../../platform/errors";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  emailVerified: true,
  createdAt: true,
} as const;

export function listUsers() {
  return prisma.user.findMany({
    select: userSelect,
    orderBy: { createdAt: "desc" },
  });
}

export async function updateUserRole(id: string, role: Role) {
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("User not found");
  }

  return prisma.user.update({
    where: { id },
    data: { role },
    select: userSelect,
  });
}
