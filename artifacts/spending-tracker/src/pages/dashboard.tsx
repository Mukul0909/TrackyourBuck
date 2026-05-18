import React from "react";
import {
  useGetMonthlySummary,
  useGetTrends,
  useGetDailySpend,
  getGetMonthlySummaryQueryKey,
  getGetDailySpendQueryKey,
  getGetTrendsQueryKey,
} from "@workspace/api-client-react";
import { useCurrency } from "@/components/currency-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight } from "lucide-react";

export default function Dashboard() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const { data: summary, isLoading: isLoadingSummary } = useGetMonthlySummary(
    { month: currentMonth },
    { query: { queryKey: getGetMonthlySummaryQueryKey({ month: currentMonth }) } }
  );
  const { data: dailySpend, isLoading: isLoadingDaily } = useGetDailySpend(
    { month: currentMonth },
    { query: { queryKey: getGetDailySpendQueryKey({ month: currentMonth }) } }
  );
  const { data: trends, isLoading: isLoadingTrends } = useGetTrends(
    { months: 6 },
    { query: { queryKey: getGetTrendsQueryKey({ months: 6 }) } }
  );
  const { formatAmount } = useCurrency();

  const COLORS = ["#2563eb", "#0891b2", "#f59e0b", "#e11d48", "#8b5cf6", "#10b981"];

  const hasIncome = (summary?.totalIncome ?? 0) > 0;
  const savingsRate = summary?.savingsRate ?? 0;
  const netSavings = summary?.netSavings ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
        <p className="text-muted-foreground">
          Here's your spending summary for {format(new Date(), "MMMM yyyy")}.
        </p>
      </div>

      {/* Top Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Spent */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Spent</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-total-spent">
                {formatAmount(summary?.totalSpent ?? 0)}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Total Income */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <div
                className="text-2xl font-bold text-emerald-600 dark:text-emerald-400"
                data-testid="text-total-income"
              >
                {hasIncome ? formatAmount(summary!.totalIncome) : "Not logged"}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Net Savings / Savings Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net Savings</CardTitle>
            {hasIncome ? (
              netSavings >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-destructive" />
              )
            ) : (
              <Wallet className="h-4 w-4 text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-28" />
            ) : hasIncome ? (
              <>
                <div
                  className={`text-2xl font-bold ${netSavings >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}
                  data-testid="text-net-savings"
                >
                  {netSavings >= 0 ? "+" : ""}
                  {formatAmount(netSavings)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {savingsRate >= 0 ? "Saved" : "Overspent"}{" "}
                  <span className="font-medium">{Math.abs(savingsRate).toFixed(1)}%</span>{" "}
                  of income
                </p>
              </>
            ) : (
              <div className="text-sm text-muted-foreground pt-1">
                Log income to see savings rate
              </div>
            )}
          </CardContent>
        </Card>

        {/* Budget Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Budget Status</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-full mt-2" />
            ) : (
              <>
                <div className="text-2xl font-bold" data-testid="text-budget-status">
                  {summary?.budgetTotal
                    ? `${Math.round((summary.budgetSpent / summary.budgetTotal) * 100)}%`
                    : "No Budget"}
                </div>
                {(summary?.budgetTotal ?? 0) > 0 && (
                  <Progress
                    value={(summary!.budgetSpent / summary!.budgetTotal) * 100}
                    className="mt-2 h-1.5"
                    indicatorClassName={
                      summary!.budgetSpent / summary!.budgetTotal > 0.9
                        ? "bg-destructive"
                        : "bg-primary"
                    }
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Savings Rate Bar — only shown when income is logged */}
      {hasIncome && !isLoadingSummary && (
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="py-4 px-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">
                  {savingsRate >= 20
                    ? "Great savings rate!"
                    : savingsRate >= 10
                    ? "Decent savings — room to improve"
                    : savingsRate >= 0
                    ? "Low savings rate this month"
                    : "You've overspent your income"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatAmount(summary!.totalIncome)} earned · {formatAmount(summary!.totalSpent)}{" "}
                  spent · {netSavings >= 0 ? "+" : ""}
                  {formatAmount(netSavings)} saved
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-2xl font-bold tabular-nums">
                  {savingsRate.toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">savings rate</div>
              </div>
            </div>
            <Progress
              value={Math.max(0, Math.min(100, savingsRate))}
              className="mt-3 h-2"
              indicatorClassName={
                savingsRate >= 20
                  ? "bg-emerald-500"
                  : savingsRate >= 0
                  ? "bg-amber-500"
                  : "bg-destructive"
              }
            />
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Daily Spend Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Daily Spending</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            {isLoadingDaily ? (
              <Skeleton className="h-full w-full" />
            ) : dailySpend && dailySpend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={dailySpend}
                  margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => format(new Date(val + "T12:00:00"), "MMM dd")}
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                    tickFormatter={(val) => `₹${val}`}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatAmount(value), "Spent"]}
                    labelFormatter={(label) => format(new Date(label + "T12:00:00"), "MMMM dd, yyyy")}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No spending data for this month yet.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Categories Donut */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Top Categories</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            {isLoadingSummary ? (
              <Skeleton className="h-full w-full rounded-full" />
            ) : summary?.topCategories && summary.topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.topCategories}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="total"
                    nameKey="category"
                  >
                    {summary.topCategories.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color || COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [formatAmount(value), name]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No categories data yet.
              </div>
            )}
          </CardContent>
        </Card>

        {/* 6-Month Trend */}
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>6-Month Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px]">
            {isLoadingTrends ? (
              <Skeleton className="h-full w-full" />
            ) : trends && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[...trends].reverse()}
                  margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="month"
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                    tickFormatter={(val) => `₹${val}`}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatAmount(value), "Total Spend"]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Bar dataKey="total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Not enough data for trends.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
