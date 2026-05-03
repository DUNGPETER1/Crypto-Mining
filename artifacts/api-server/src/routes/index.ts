import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import investmentsRouter from "./investments";
import transactionsRouter from "./transactions";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(investmentsRouter);
router.use(transactionsRouter);
router.use(adminRouter);

export default router;
