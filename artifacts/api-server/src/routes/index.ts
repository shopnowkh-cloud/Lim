import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import passwordRouter from "./password.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(passwordRouter);

export default router;
