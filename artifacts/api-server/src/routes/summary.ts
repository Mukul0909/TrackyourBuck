import { Router, type IRouter } from "express";
import { gte, lte, and, sql, desc } from "drizzle-orm";
import { db, transactionsTable, budgetsTable, categoriesTable, incomeTable } from "@workspace/db";
import {
  GetMonthlySummaryQueryParams,
  GetCategorySummaryQueryParams,
  GetTrendsQueryParams,
  GetDailySpendQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthBounds(month: string): { start: string; end: string } {
  const [year, mo] = month.split("-");
  const start = `${year}-${mo}-01`;
  const endDate = new Date(Number(year), Number(mo), 0);
  const end = endDate.toISOString().split("T")[0];
  return { start, end };
}

router.get("/summary/monthly", async (req, res): Promise<void> => {
  const query = GetMonthlySummaryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const month = query.data.month ?? currentMonth();
  const { start, end } = monthBounds(month);

  const [year, mo] = month.split("-");
  const monthDate = `${year}-${mo}-01`;

  const txns = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    );

  const categories = await db.select().from(categoriesTable);
  const catMap = new Map(categories.map((c) => [c.name, c]));

  const budgets = await db
    .select()
    .from(budgetsTable)
    .where(and(gte(budgetsTable.month, monthDate), lte(budgetsTable.month, monthDate)));

  const overallBudget = budgets.find((b) => b.category == null);
  const categoryBudgetMap = new Map(
    budgets.filter((b) => b.category != null).map((b) => [b.category!, Number(b.amount)])
  );

  const incomeEntries = await db
    .select()
    .from(incomeTable)
    .where(
      and(
        gte(incomeTable.date, start),
        lte(incomeTable.date, end)
      )
    );

  const totalIncome = incomeEntries.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalSpent = txns.reduce((sum, t) => sum + Number(t.amount), 0);
  const transactionCount = txns.length;

  const daysInMonth = new Date(Number(year), Number(mo), 0).getDate();
  const today = new Date();
  const daysElapsed =
    today.getFullYear() === Number(year) && today.getMonth() + 1 === Number(mo)
      ? today.getDate()
      : daysInMonth;

  const averageDailySpend = daysElapsed > 0 ? totalSpent / daysElapsed : 0;

  const catTotals = new Map<string, { total: number; count: number }>();
  for (const t of txns) {
    const existing = catTotals.get(t.category) ?? { total: 0, count: 0 };
    existing.total += Number(t.amount);
    existing.count += 1;
    catTotals.set(t.category, existing);
  }

  const topCategories = Array.from(catTotals.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 5)
    .map(([cat, { total, count }]) => {
      const info = catMap.get(cat);
      return {
        category: cat,
        total,
        count,
        percentage: totalSpent > 0 ? (total / totalSpent) * 100 : 0,
        icon: info?.icon ?? "💰",
        color: info?.color ?? "#6366f1",
        budgetAmount: categoryBudgetMap.get(cat) ?? null,
      };
    });

  const biggestTransactions = txns
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5)
    .map((t) => ({
      ...t,
      amount: Number(t.amount),
      date: t.date,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    }));

  const netSavings = totalIncome - totalSpent;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  res.json({
    month,
    totalSpent,
    transactionCount,
    averageDailySpend,
    budgetTotal: overallBudget ? Number(overallBudget.amount) : 0,
    budgetSpent: totalSpent,
    totalIncome,
    netSavings,
    savingsRate,
    topCategories,
    biggestTransactions,
  });
});

router.get("/summary/category", async (req, res): Promise<void> => {
  const query = GetCategorySummaryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const month = query.data.month ?? currentMonth();
  const { start, end } = monthBounds(month);
  const [year, mo] = month.split("-");
  const monthDate = `${year}-${mo}-01`;

  const txns = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    );

  const categories = await db.select().from(categoriesTable);
  const catMap = new Map(categories.map((c) => [c.name, c]));

  const budgets = await db
    .select()
    .from(budgetsTable)
    .where(and(gte(budgetsTable.month, monthDate), lte(budgetsTable.month, monthDate)));

  const categoryBudgetMap = new Map(
    budgets.filter((b) => b.category != null).map((b) => [b.category!, Number(b.amount)])
  );

  const totalSpent = txns.reduce((sum, t) => sum + Number(t.amount), 0);
  const catTotals = new Map<string, { total: number; count: number }>();
  for (const t of txns) {
    const existing = catTotals.get(t.category) ?? { total: 0, count: 0 };
    existing.total += Number(t.amount);
    existing.count += 1;
    catTotals.set(t.category, existing);
  }

  const result = Array.from(catTotals.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cat, { total, count }]) => {
      const info = catMap.get(cat);
      return {
        category: cat,
        total,
        count,
        percentage: totalSpent > 0 ? (total / totalSpent) * 100 : 0,
        icon: info?.icon ?? "💰",
        color: info?.color ?? "#6366f1",
        budgetAmount: categoryBudgetMap.get(cat) ?? null,
      };
    });

  res.json(result);
});

router.get("/summary/trends", async (req, res): Promise<void> => {
  const query = GetTrendsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const numMonths = query.data.months ?? 6;
  const categories = await db.select().from(categoriesTable);
  const catMap = new Map(categories.map((c) => [c.name, c]));

  const now = new Date();
  const result = [];

  for (let i = numMonths - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const month = `${year}-${mo}`;
    const { start, end } = monthBounds(month);

    const txns = await db
      .select()
      .from(transactionsTable)
      .where(
        and(
          gte(transactionsTable.date, start),
          lte(transactionsTable.date, end)
        )
      );

    const total = txns.reduce((sum, t) => sum + Number(t.amount), 0);

    const catTotals = new Map<string, { total: number; count: number }>();
    for (const t of txns) {
      const existing = catTotals.get(t.category) ?? { total: 0, count: 0 };
      existing.total += Number(t.amount);
      existing.count += 1;
      catTotals.set(t.category, existing);
    }

    const byCategory = Array.from(catTotals.entries()).map(([cat, { total: catTotal, count }]) => {
      const info = catMap.get(cat);
      return {
        category: cat,
        total: catTotal,
        count,
        percentage: total > 0 ? (catTotal / total) * 100 : 0,
        icon: info?.icon ?? "💰",
        color: info?.color ?? "#6366f1",
        budgetAmount: null,
      };
    });

    result.push({
      month,
      total,
      transactionCount: txns.length,
      byCategory,
    });
  }

  res.json(result);
});

router.get("/summary/daily", async (req, res): Promise<void> => {
  const query = GetDailySpendQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const month = query.data.month ?? currentMonth();
  const { start, end } = monthBounds(month);

  const rows = await db
    .select({
      date: transactionsTable.date,
      total: sql<number>`sum(${transactionsTable.amount}::numeric)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(transactionsTable)
    .where(
      and(
        gte(transactionsTable.date, start),
        lte(transactionsTable.date, end)
      )
    )
    .groupBy(transactionsTable.date)
    .orderBy(transactionsTable.date);

  res.json(rows);
});

router.get("/summary/recurring", async (req, res): Promise<void> => {
  const rawMonths = req.query.months;
  const numMonths = rawMonths ? parseInt(String(rawMonths), 10) : 6;

  const categories = await db.select().from(categoriesTable);
  const catMap = new Map(categories.map((c) => [c.name, c]));

  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth() - numMonths, 1);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  const txns = await db
    .select()
    .from(transactionsTable)
    .where(gte(transactionsTable.date, cutoffStr))
    .orderBy(transactionsTable.date);

  // Group by category, then cluster by amount (within ±15%)
  const byCat = new Map<string, typeof txns>();
  for (const t of txns) {
    const list = byCat.get(t.category) ?? [];
    list.push(t);
    byCat.set(t.category, list);
  }

  type Pattern = {
    category: string;
    icon: string;
    color: string;
    typicalAmount: number;
    monthsSeen: string[];
    occurrences: number;
    confidence: number;
    descriptions: string[];
    transactionIds: number[];
    allMarkedRecurring: boolean;
  };

  const patterns: Pattern[] = [];

  for (const [cat, txList] of byCat.entries()) {
    const info = catMap.get(cat);
    const clustered: Array<typeof txns> = [];

    for (const t of txList) {
      const amt = Number(t.amount);
      let placed = false;
      for (const cluster of clustered) {
        const ref = Number(cluster[0].amount);
        const diff = Math.abs(amt - ref) / ref;
        if (diff <= 0.15) {
          cluster.push(t);
          placed = true;
          break;
        }
      }
      if (!placed) clustered.push([t]);
    }

    for (const cluster of clustered) {
      const months = [...new Set(cluster.map((t) => t.date.substring(0, 7)))];
      if (months.length < 2) continue;

      const amounts = cluster.map((t) => Number(t.amount));
      const typicalAmount = amounts.reduce((s, a) => s + a, 0) / amounts.length;
      const descriptions = [
        ...new Set(cluster.map((t) => t.description).filter(Boolean) as string[]),
      ].slice(0, 3);
      const allMarkedRecurring = cluster.every((t) => t.isRecurring);
      const confidence = Math.min(1, months.length / numMonths);

      patterns.push({
        category: cat,
        icon: info?.icon ?? "💰",
        color: info?.color ?? "#6366f1",
        typicalAmount: Math.round(typicalAmount * 100) / 100,
        monthsSeen: months.sort(),
        occurrences: cluster.length,
        confidence,
        descriptions,
        transactionIds: cluster.map((t) => t.id),
        allMarkedRecurring,
      });
    }
  }

  // Sort by confidence desc, then by typicalAmount desc
  patterns.sort((a, b) => b.confidence - a.confidence || b.typicalAmount - a.typicalAmount);

  res.json(patterns);
});

export default router;
