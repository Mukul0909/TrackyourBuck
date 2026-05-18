import { Router, type IRouter } from "express";
import healthRouter from "./health";
import transactionsRouter from "./transactions";
import budgetsRouter from "./budgets";
import categoriesRouter from "./categories";
import summaryRouter from "./summary";
import exportRouter from "./export";
import incomeRouter from "./income";

const router: IRouter = Router();

router.use(healthRouter);
router.use(transactionsRouter);
router.use(budgetsRouter);
router.use(categoriesRouter);
router.use(summaryRouter);
router.use(exportRouter);
router.use(incomeRouter);

export default router;
