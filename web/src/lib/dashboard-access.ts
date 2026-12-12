import { redirect } from "next/navigation";

import { getServerSession, type ServerSessionUser } from "./server-session";

import type { UserRole } from "@/types/user";

export async function requireSession(): Promise<ServerSessionUser> {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  return session.user;
}

export async function requireRole(roles: readonly UserRole[]): Promise<ServerSessionUser> {
  const user = await requireSession();

  if (!roles.includes(user.role)) {
    redirect("/dashboard?denied=1");
  }

  return user;
}
