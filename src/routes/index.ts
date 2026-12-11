import { availabilityRouter } from "@/availability/availability.route";
import { paymentRouter } from "@/modules/payment/payment.route";
import { trainRouter } from "@/modules/train/train.route";
import { Router } from "express";

const router = Router();
router.use('/trains', trainRouter)
router.use('/availability', availabilityRouter)
router.use('/payment', paymentRouter);

export default router;