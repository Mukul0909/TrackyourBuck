import { Router, type IRouter } from "express";
import { eq, and, gte, lte, like, desc, sql } from "drizzle-orm";
import { db, transactionsTable } from "@workspace/db";
import {
  ListTransactionsQueryParams,
  CreateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  UpdateTransactionBody,
  DeleteTransactionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/transactions", async (req, res): Promise<void> => {
  const query = ListTransactionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const {
    month,
    category,
    paymentMethod,
    search,
    minAmount,
    maxAmount,
    startDate,
    endDate,
    tags,
    page = 1,
    limit = 50,
  } = query.data;

  const conditions = [];

  if (month) {
    const [year, mo] = month.split("-");
    const start = `${year}-${mo}-01`;
    const end = new Date(Number(year), Number(mo), 0).toISOString().split("T")[0];
    conditions.push(gte(transactionsTable.date, start));
    conditions.push(lte(transactionsTable.date, end));
  }

  if (startDate) conditions.push(gte(transactionsTable.date, startDate));
  if (endDate) conditions.push(lte(transactionsTable.date, endDate));
  if (category) conditions.push(eq(transactionsTable.category, category));
  if (paymentMethod) conditions.push(eq(transactionsTable.paymentMethod, paymentMethod));
  if (search) conditions.push(like(transactionsTable.description, `%${search}%`));
  if (minAmount) conditions.push(gte(transactionsTable.amount, String(minAmount)));
  if (maxAmount) conditions.push(lte(transactionsTable.amount, String(maxAmount)));
  if (tags) conditions.push(like(transactionsTable.tags, `%${tags}%`));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactionsTable)
    .where(where);

  const pageNum = page ?? 1;
  const limitNum = limit ?? 50;
  const offset = (pageNum - 1) * limitNum;

  const data = await db
    .select()
    .from(transactionsTable)
    .where(where)
    .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
    .limit(limitNum)
    .offset(offset);

  const formatted = data.map((t) => ({
    ...t,
    amount: Number(t.amount),
    date: t.date,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  res.json({ data: formatted, total: count, page: pageNum, limit: limitNum });
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [t] = await db
    .insert(transactionsTable)
    .values({
      amount: String(parsed.data.amount),
      category: parsed.data.category,
      date: parsed.data.date,
      description: parsed.data.description ?? null,
      paymentMethod: parsed.data.paymentMethod ?? null,
      tags: parsed.data.tags ?? null,
      isRecurring: parsed.data.isRecurring ?? false,
    })
    .returning();

  res.status(201).json({
    ...t,
    amount: Number(t.amount),
    date: t.date,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  });
});

router.get("/transactions/:id", async (req, res): Promise<void> => {
  const params = GetTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [t] = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.id, params.data.id));

  if (!t) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({
    ...t,
    amount: Number(t.amount),
    date: t.date,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  });
});

router.put("/transactions/:id", async (req, res): Promise<void> => {
  const params = UpdateTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.amount != null) updates.amount = String(parsed.data.amount);
  if (parsed.data.category != null) updates.category = parsed.data.category;
  if (parsed.data.date != null) updates.date = parsed.data.date;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.paymentMethod !== undefined) updates.paymentMethod = parsed.data.paymentMethod;
  if (parsed.data.tags !== undefined) updates.tags = parsed.data.tags;
  if (parsed.data.isRecurring != null) updates.isRecurring = parsed.data.isRecurring;

  const [t] = await db
    .update(transactionsTable)
    .set(updates)
    .where(eq(transactionsTable.id, params.data.id))
    .returning();

  if (!t) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({
    ...t,
    amount: Number(t.amount),
    date: t.date,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  });
});

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const params = DeleteTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [t] = await db
    .delete(transactionsTable)
    .where(eq(transactionsTable.id, params.data.id))
    .returning();

  if (!t) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({ success: true });
});

export default router;
