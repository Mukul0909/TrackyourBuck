import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { db, incomeTable } from "@workspace/db";
import {
  ListIncomeQueryParams,
  CreateIncomeBody,
  UpdateIncomeParams,
  UpdateIncomeBody,
  DeleteIncomeParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/income", async (req, res): Promise<void> => {
  const query = ListIncomeQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { month, page = 1, limit = 50 } = query.data;

  const conditions = [];
  if (month) {
    const [year, mo] = month.split("-");
    const start = `${year}-${mo}-01`;
    const end = new Date(Number(year), Number(mo), 0).toISOString().split("T")[0];
    conditions.push(gte(incomeTable.date, start));
    conditions.push(lte(incomeTable.date, end));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(incomeTable)
    .where(where);

  const pageNum = page ?? 1;
  const limitNum = limit ?? 50;
  const offset = (pageNum - 1) * limitNum;

  const data = await db
    .select()
    .from(incomeTable)
    .where(where)
    .orderBy(desc(incomeTable.date), desc(incomeTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const formatted = data.map((e) => ({
    ...e,
    amount: Number(e.amount),
    date: e.date,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));

  res.json({ data: formatted, total: count, page: pageNum, limit: limitNum });
});

router.post("/income", async (req, res): Promise<void> => {
  const parsed = CreateIncomeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [e] = await db
    .insert(incomeTable)
    .values({
      amount: String(parsed.data.amount),
      source: parsed.data.source,
      date: parsed.data.date,
      description: parsed.data.description ?? null,
      isRecurring: parsed.data.isRecurring ?? false,
    })
    .returning();

  res.status(201).json({
    ...e,
    amount: Number(e.amount),
    date: e.date,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  });
});

router.put("/income/:id", async (req, res): Promise<void> => {
  const params = UpdateIncomeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateIncomeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.amount != null) updates.amount = String(parsed.data.amount);
  if (parsed.data.source != null) updates.source = parsed.data.source;
  if (parsed.data.date != null) updates.date = parsed.data.date;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.isRecurring != null) updates.isRecurring = parsed.data.isRecurring;

  const [e] = await db
    .update(incomeTable)
    .set(updates)
    .where(eq(incomeTable.id, params.data.id))
    .returning();

  if (!e) {
    res.status(404).json({ error: "Income entry not found" });
    return;
  }

  res.json({
    ...e,
    amount: Number(e.amount),
    date: e.date,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  });
});

router.delete("/income/:id", async (req, res): Promise<void> => {
  const params = DeleteIncomeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [e] = await db
    .delete(incomeTable)
    .where(eq(incomeTable.id, params.data.id))
    .returning();

  if (!e) {
    res.status(404).json({ error: "Income entry not found" });
    return;
  }

  res.json({ success: true });
});

export default router;
