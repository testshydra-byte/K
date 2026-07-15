import { Router } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import configRouter from "./config";
import usersRouter from "./users";
import installmentsRouter from "./installments";
import rankingRouter from "./ranking";
import notificationsRouter from "./notifications";
import dashboardRouter from "./dashboard";

const router = Router();

router.use("/healthz", healthRouter);
router.use("/auth", authRouter);
router.use("/config", configRouter);
router.use("/users", usersRouter);
router.use("/", installmentsRouter);
router.use("/ranking", rankingRouter);
router.use("/notifications", notificationsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
