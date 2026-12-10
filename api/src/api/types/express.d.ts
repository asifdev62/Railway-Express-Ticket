import type { AuthSession } from "../../infrastructure/auth/auth";

declare global {
  namespace Express {
    interface Request {
      user?: AuthSession["user"];
      session?: AuthSession["session"];
    }
  }
}

export {};
