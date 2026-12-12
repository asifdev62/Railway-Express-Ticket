import { db } from "@/config/db";
import { env } from "@/config/env";

/**
 * Promotes accounts listed in `ADMIN_EMAILS` so the first admin always has a
 * way into the role console. Delete the variable after the first admin is
 * created if you no longer want environment-driven promotions.
 */
export async function promoteBootstrapAdmins(): Promise<void> {
  if (env.adminEmails.length === 0) {
    return;
  }

  await db
    .collection("user")
    .updateMany(
      { email: { $in: env.adminEmails } },
      { $set: { role: "admin", updatedAt: new Date() } },
      { collation: { locale: "en", strength: 2 } },
    );
}
