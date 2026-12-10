import type { Role } from "@repo/shared";
import { headers } from "next/headers";

export type ServerSession = {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role | null;
  };
  session: {
    id: string;
    expiresAt: string;
  };
};

export async function getServerSession(): Promise<ServerSession | null> {
  const cookie = (await headers()).get("cookie");

  if (!cookie) {
    return null;
  }

  const apiUrl = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
  const response = await fetch(`${apiUrl}/api/auth/get-session`, {
    headers: { cookie },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const session = (await response.json()) as ServerSession | null;

  return session;
}
