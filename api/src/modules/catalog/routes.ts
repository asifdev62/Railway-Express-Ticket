import { Router } from "express";

import { requireAuth, requireRole } from "../auth/middleware";
import * as controller from "./controller";

export const catalogRouter = Router();

catalogRouter.get("/stations", controller.listActiveStations);
catalogRouter.get("/stations/:id", controller.getStation);
catalogRouter.get("/journeys/search", controller.searchJourneys);

export const adminCatalogRouter = Router();

adminCatalogRouter.use(requireAuth, requireRole("ADMIN"));

adminCatalogRouter.get("/stations", controller.listStations);
adminCatalogRouter.post("/stations", controller.createStation);
adminCatalogRouter.get("/stations/:id", controller.getStation);
adminCatalogRouter.patch("/stations/:id", controller.updateStation);
adminCatalogRouter.delete("/stations/:id", controller.deleteStation);

adminCatalogRouter.get("/trains", controller.listTrains);
adminCatalogRouter.post("/trains", controller.createTrain);
adminCatalogRouter.get("/trains/:id", controller.getTrain);
adminCatalogRouter.patch("/trains/:id", controller.updateTrain);
adminCatalogRouter.delete("/trains/:id", controller.deleteTrain);

adminCatalogRouter.put("/trains/:trainId/coaches", controller.replaceCoaches);
adminCatalogRouter.post("/trains/:trainId/coaches", controller.addCoach);
adminCatalogRouter.patch("/trains/:trainId/coaches/:coachId", controller.updateCoach);
adminCatalogRouter.delete("/trains/:trainId/coaches/:coachId", controller.deleteCoach);

adminCatalogRouter.get("/routes", controller.listRoutes);
adminCatalogRouter.post("/routes", controller.createRoute);
adminCatalogRouter.get("/routes/:id", controller.getRoute);
adminCatalogRouter.patch("/routes/:id", controller.updateRoute);
adminCatalogRouter.delete("/routes/:id", controller.deleteRoute);

adminCatalogRouter.get("/schedules", controller.listSchedules);
adminCatalogRouter.post("/schedules", controller.createSchedule);
adminCatalogRouter.get("/schedules/:id", controller.getSchedule);
adminCatalogRouter.patch("/schedules/:id", controller.updateSchedule);
adminCatalogRouter.delete("/schedules/:id", controller.deleteSchedule);
