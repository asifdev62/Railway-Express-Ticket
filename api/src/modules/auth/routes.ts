import { updateRoleSchema } from "@repo/shared";
import { Router } from "express";

import { ValidationError } from "../../platform/errors";
import { validateBody } from "../../api/middleware/validate";
import { requireAuth, requireRole } from "./middleware";
import { listUsers, updateUserRole } from "../../infrastructure/repositories/auth.repository";

export const authRouter = Router();

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({
    user: req.user,
    session: req.session,
  });
});

authRouter.get("/staff/overview", requireAuth, requireRole("ADMIN", "STAFF"), (_req, res) => {
  res.json({
    data: {
      message: "Staff access granted",
    },
  });
});

authRouter.get("/admin/users", requireAuth, requireRole("ADMIN"), async (_req, res) => {
  res.json({
    data: await listUsers(),
  });
});

authRouter.patch(
  "/admin/users/:id/role",
  requireAuth,
  requireRole("ADMIN"),
  validateBody(updateRoleSchema),
  async (req, res) => {
    const { role } = updateRoleSchema.parse(req.body);
    const userId = req.params.id;

    if (typeof userId !== "string") {
      throw new ValidationError("Invalid user id");
    }

    const user = await updateUserRole(userId, role);

    res.json({ data: user });
  },
);
