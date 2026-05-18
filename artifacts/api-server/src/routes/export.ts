import { Router, type IRouter } from "express";
import { gte, lte, and } from "drizzle-orm";
import { db, transactionsTable } from "@workspace/db";
import {
  ExportCsvQueryParams,
  ExportExcelQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getDateRange(
  month?: string | null,
  startDate?: string | null,
  endDate?: string | null
): { start: string; end: string } {
  if (month) {
    const [year, mo] = month.split("-");
    const start = `${year}-${mo}-01`;
    const end = new Date(Number(year), Number(mo), 0).toISOString().split("T")[0];
    return { start, end };
  }
  if (startDate && endDate) return { start: startDate, end: endDate };
  const now = new Date();
  const year = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, "0");
  return { start: `${year}-${mo}-01`, end: now.toISOString().split("T")[0] };
}

router.get("/export/csv", async (req, res): Promise<void> => {
  const query = ExportCsvQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { start, end } = getDateRange(
    query.data.month,
    query.data.startDate,
    query.data.endDate
  );

  const txns = await db
    .select()
    .from(transactionsTable)
    .where(and(gte(transactionsTable.date, start), lte(transactionsTable.date, end)))
    .orderBy(transactionsTable.date);

  const header = "Date,Category,Amount,Description,PaymentMethod,Tags,IsRecurring\n";
  const rows = txns
    .map((t) => {
      const esc = (v: string | null | undefined) =>
        v ? `"${v.replace(/"/g, '""')}"` : "";
      return [
        t.date,
        esc(t.category),
        Number(t.amount).toFixed(2),
        esc(t.description),
        esc(t.paymentMethod),
        esc(t.tags),
        t.isRecurring ? "true" : "false",
      ].join(",");
    })
    .join("\n");

  const csv = header + rows;

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="spending-export-${start}-to-${end}.csv"`
  );
  res.send(csv);
});

router.get("/export/excel", async (req, res): Promise<void> => {
  const query = ExportExcelQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { start, end } = getDateRange(
    query.data.month,
    query.data.startDate,
    query.data.endDate
  );

  const txns = await db
    .select()
    .from(transactionsTable)
    .where(and(gte(transactionsTable.date, start), lte(transactionsTable.date, end)))
    .orderBy(transactionsTable.date);

  const { utils, write } = await import("xlsx");

  const rawData = txns.map((t) => ({
    Date: t.date,
    Category: t.category,
    Amount: Number(t.amount),
    Description: t.description ?? "",
    "Payment Method": t.paymentMethod ?? "",
    Tags: t.tags ?? "",
    "Is Recurring": t.isRecurring ? "Yes" : "No",
  }));

  const monthTotals: Record<string, Record<string, number>> = {};
  for (const t of txns) {
    const month = t.date.substring(0, 7);
    if (!monthTotals[month]) monthTotals[month] = {};
    monthTotals[month][t.category] =
      (monthTotals[month][t.category] ?? 0) + Number(t.amount);
  }

  const allCategories = [...new Set(txns.map((t) => t.category))];
  const summaryData = Object.entries(monthTotals).map(([month, cats]) => {
    const row: Record<string, string | number> = { Month: month };
    for (const cat of allCategories) {
      row[cat] = cats[cat] ?? 0;
    }
    row["Total"] = Object.values(cats).reduce((s, v) => s + v, 0);
    return row;
  });

  const wb = utils.book_new();
  const ws1 = utils.json_to_sheet(rawData);
  const ws2 = utils.json_to_sheet(summaryData);

  utils.book_append_sheet(wb, ws1, "Raw Data");
  utils.book_append_sheet(wb, ws2, "Monthly Summary");

  const buf = write(wb, { type: "buffer", bookType: "xlsx" });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="spending-export-${start}-to-${end}.xlsx"`
  );
  res.send(buf);
});

export default router;
