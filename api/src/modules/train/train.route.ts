import { Router } from "express";

import trainController from "./train.controller";
export const trainRouter = Router();
trainRouter.get('/',trainController.getAllTrains)