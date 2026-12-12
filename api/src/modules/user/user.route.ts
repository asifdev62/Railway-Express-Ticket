import { Router } from "express";

import { requireRole } from "@/auth/require-role";

import { getUsers, setUserRole } from "./user.controller";

export const userRouter = Router();

userRouter.use(requireRole("admin"));
userRouter.get("/", getUsers);
userRouter.patch("/:id/role", setUserRole);
