"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false },
      },
    }),
  ],
});

export type AuthSession = typeof authClient.$Infer.Session;

export type UserRole = "passenger" | "operator" | "admin";
