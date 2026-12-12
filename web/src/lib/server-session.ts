import { cookies } from "next/headers";
import { cache } from "react";

import { isUserRole, type UserRole } from "@/types/user";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";

export interface ServerSessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
}

export interface ServerSession {
  user: ServerSessionUser;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Resolves the Better Auth session on the server by forwarding the request
 * cookies to the API. Cached per request so layouts and pages share one call.
 */
export const getServerSession = cache(async (): Promise<ServerSession | null> => {
  const cookieHeader = (await cookies()).toString();

  if (!cookieHeader) {
    return null;
  }

  try {
    const response = await fetch(`${apiInternalUrl}/api/auth/get-session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data: unknown = await response.json();

    if (!isRecord(data) || !isRecord(data.user)) {
      return null;
    }

    const { user } = data;
    const id = typeof user.id === "string" ? user.id : null;
    const email = typeof user.email === "string" ? user.email : null;

    if (!id || !email) {
      return null;
    }

    return {
      user: {
        id,
        name: typeof user.name === "string" ? user.name : "",
        email,
        image: typeof user.image === "string" ? user.image : null,
        role: isUserRole(user.role) ? user.role : "passenger",
      },
    };
  } catch {
    return null;
  }
});
