import React from "react";
import { useGetMonthlySummary, useGetTrends, useGetDailySpend } from "@workspace/api-client-react";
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
  Cell
} from "recharts";

export default function Dashboard() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const { data: summary, isLoading: isLoadingSummary } = useGetMonthlySummary({ month: currentMonth });
  const { data: dailySpend, isLoading: isLoadingDaily } = useGetDailySpend({ month: currentMonth });
  const { data: trends, isLoading: isLoadingTrends } = useGetTrends({ months: 6 });
  const { formatAmount } = useCurrency();

  const COLORS = ['#2563eb', '#0891b2', '#f59e0b', '#e11d48', '#8b5cf6', '#10b981'];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
        <p className="text-muted-foreground">Here's your spending summary for {format(new Date(), "MMMM yyyy")}.</p>
      </div>

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{formatAmount(summary?.totalSpent || 0)}</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Status</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-full mt-2" />
            ) : (
              <>
                <div className="text-2xl font-bold">
                  {summary?.budgetTotal ? `${Math.round((summary.budgetSpent / summary.budgetTotal) * 100)}%` : 'No Budget'}
                </div>
                {summary?.budgetTotal > 0 && (
                  <Progress 
                    value={(summary.budgetSpent / summary.budgetTotal) * 100} 
                    className="mt-2"
                    indicatorClassName={(summary.budgetSpent / summary.budgetTotal) > 0.9 ? 'bg-destructive' : 'bg-primary'}
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Average</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{formatAmount(summary?.averageDailySpend || 0)}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <div className="text-2xl font-bold">{summary?.transactionCount || 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Daily Spend Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Daily Spending</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isLoadingDaily ? (
              <Skeleton className="h-full w-full" />
            ) : dailySpend && dailySpend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailySpend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => format(new Date(val), "MMM dd")} 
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
                    labelFormatter={(label) => format(new Date(label), "MMMM dd, yyyy")}
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                  <Line type="monotone" dataKey="total" stroke="var(--primary)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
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
          <CardContent className="h-[300px]">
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
                    paddingAngle={5}
                    dataKey="total"
                    nameKey="category"
                  >
                    {summary.topCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => formatAmount(value)}
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                No categories data yet.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Month over Month Trends */}
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>6-Month Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isLoadingTrends ? (
              <Skeleton className="h-full w-full" />
            ) : trends && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...trends].reverse()} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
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
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                  <Bar dataKey="total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                Not enough data for trends.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
