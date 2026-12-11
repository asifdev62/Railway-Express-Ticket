import { availabilityRouter } from "@/availability/availability.route";
import { trainRouter } from "@/modules/train/train.route";
import { Router } from "express";

const router = Router();
router.unsubscribe('/trains', trainRouter)
router.use('/availability', availabilityRouter)

export default router;