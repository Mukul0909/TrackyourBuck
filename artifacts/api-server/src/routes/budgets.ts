import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, budgetsTable } from "@workspace/db";
import {
  ListBudgetsQueryParams,
  CreateBudgetBody,
  DeleteBudgetParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/budgets", async (req, res): Promise<void> => {
  const query = ListBudgetsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { month } = query.data;

  let rows;
  if (month) {
    const [year, mo] = month.split("-");
    const monthDate = `${year}-${mo}-01`;
    rows = await db
      .select()
      .from(budgetsTable)
      .where(eq(budgetsTable.month, monthDate));
  } else {
    rows = await db.select().from(budgetsTable);
  }

  res.json(
    rows.map((b) => ({
      ...b,
      amount: Number(b.amount),
      month: b.month,
    }))
  );
});

router.post("/budgets", async (req, res): Promise<void> => {
  const parsed = CreateBudgetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [year, mo] = parsed.data.month.split("-");
  const monthDate = `${year}-${mo}-01`;

  const [b] = await db
    .insert(budgetsTable)
    .values({
      category: parsed.data.category ?? null,
      amount: String(parsed.data.amount),
      month: monthDate,
    })
    .returning();

  res.status(201).json({
    ...b,
    amount: Number(b.amount),
    month: b.month,
  });
});

router.delete("/budgets/:id", async (req, res): Promise<void> => {
  const params = DeleteBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [b] = await db
    .delete(budgetsTable)
    .where(eq(budgetsTable.id, params.data.id))
    .returning();

  if (!b) {
    res.status(404).json({ error: "Budget not found" });
    return;
  }

  res.json({ success: true });
});

export default router;
