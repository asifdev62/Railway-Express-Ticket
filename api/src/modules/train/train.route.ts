import { Router } from "express";

import { requireRole } from "@/auth/require-role";

import {
  createTrainController,
  deleteTrainController,
  getTrainByIdController,
  getTrains,
  updateTrainController,
} from "./train.controller";

export const trainRouter = Router();

trainRouter.get("/", getTrains);
trainRouter.get("/:id", getTrainByIdController);
trainRouter.post("/", requireRole("admin", "operator"), createTrainController);
trainRouter.patch("/:id", requireRole("admin", "operator"), updateTrainController);
trainRouter.delete("/:id", requireRole("admin", "operator"), deleteTrainController);
