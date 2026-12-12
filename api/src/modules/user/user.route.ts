import { Router } from "express";

import { requireAuth } from "@/auth/require-auth";

import { getUsers, setUserRole } from "./user.controller";

export const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get("/", getUsers);
userRouter.patch("/:id/role", setUserRole);
