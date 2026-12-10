import { prisma } from "@repo/db";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { env } from "../config/env";

const toEmailSet = (value: string) =>
  new Set(
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );

const adminEmails = toEmailSet(env.ADMIN_EMAILS);
const staffEmails = toEmailSet(env.STAFF_EMAILS);

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: env.TRUSTED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  user: {
    additionalFields: {
      role: {
        type: ["PASSENGER", "ADMIN", "STAFF"],
        required: false,
        defaultValue: "PASSENGER",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const email = user.email.toLowerCase();
          const role = adminEmails.has(email)
            ? "ADMIN"
            : staffEmails.has(email)
              ? "STAFF"
              : "PASSENGER";

          return { data: { ...user, role } };
        },
      },
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
