import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  useListIncome,
  useCreateIncome,
  useDeleteIncome,
  getListIncomeQueryKey,
  getGetMonthlySummaryQueryKey,
} from "@workspace/api-client-react";
import { useCurrency } from "@/components/currency-provider";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, TrendingUp, Loader2, RefreshCw } from "lucide-react";

const INCOME_SOURCES = [
  "Salary",
  "Freelance",
  "Business",
  "Investments",
  "Rental Income",
  "Side Hustle",
  "Bonus",
  "Gift",
  "Other",
];

const SOURCE_COLORS: Record<string, string> = {
  Salary: "#10b981",
  Freelance: "#6366f1",
  Business: "#f59e0b",
  Investments: "#3b82f6",
  "Rental Income": "#8b5cf6",
  "Side Hustle": "#ec4899",
  Bonus: "#22c55e",
  Gift: "#f97316",
  Other: "#64748b",
};

const formSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  source: z.string().min(1, "Source is required"),
  date: z.string().min(1, "Date is required"),
  description: z.string().optional(),
  isRecurring: z.boolean().default(false),
});

type IncomeFormValues = z.infer<typeof formSchema>;

function AddIncomeDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createIncome = useCreateIncome();

  const form = useForm<IncomeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: undefined,
      source: "Salary",
      date: format(new Date(), "yyyy-MM-dd"),
      description: "",
      isRecurring: false,
    },
  });

  const onSubmit = (values: IncomeFormValues) => {
    createIncome.mutate(
      { data: values },
      {
        onSuccess: () => {
          toast({ title: "Income logged", description: `${values.source} entry added.` });
          queryClient.invalidateQueries({ queryKey: getListIncomeQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMonthlySummaryQueryKey() });
          form.reset({
            amount: undefined,
            source: "Salary",
            date: format(new Date(), "yyyy-MM-dd"),
            description: "",
            isRecurring: false,
          });
          onClose();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to log income." });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Log Income</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        value={field.value ?? ""}
                        data-testid="input-income-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} data-testid="input-income-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="source"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Source</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-income-source">
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {INCOME_SOURCES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. April salary, client payment..." {...field} data-testid="input-income-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isRecurring"
              render={({ field }) => (
                <FormItem className="flex items-center gap-3 space-y-0">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="h-4 w-4 rounded border-border"
                      data-testid="checkbox-income-recurring"
                    />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">This is a recurring income</FormLabel>
                </FormItem>
              )}
            />

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createIncome.isPending} data-testid="button-submit-income">
                {createIncome.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Income
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Income() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const { data: incomeList, isLoading } = useListIncome(
    { month: selectedMonth, limit: 100 },
    { query: { queryKey: getListIncomeQueryKey({ month: selectedMonth, limit: 100 }) } }
  );
  const deleteIncome = useDeleteIncome();
  const queryClient = useQueryClient();
  const { formatAmount } = useCurrency();
  const { toast } = useToast();

  const totalIncome = incomeList?.data.reduce((sum, e) => sum + e.amount, 0) ?? 0;

  const bySource = incomeList?.data.reduce(
    (acc, e) => {
      acc[e.source] = (acc[e.source] ?? 0) + e.amount;
      return acc;
    },
    {} as Record<string, number>
  ) ?? {};

  const handleDelete = (id: number) => {
    if (!confirm("Delete this income entry?")) return;
    deleteIncome.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Income entry deleted" });
          queryClient.invalidateQueries({ queryKey: getListIncomeQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMonthlySummaryQueryKey() });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Income</h2>
          <p className="text-muted-foreground">Track your earnings and see your net savings rate.</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-40"
            data-testid="input-month-filter"
          />
          <Button onClick={() => setIsAddOpen(true)} data-testid="button-add-income">
            <Plus className="h-4 w-4 mr-2" />
            Log Income
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400" data-testid="text-total-income">
                {formatAmount(totalIncome)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Entries</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-income-count">
                {incomeList?.total ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        {Object.keys(bySource).length > 0 && (
          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Top Source</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <div className="text-2xl font-bold" data-testid="text-top-source">
                  {Object.entries(bySource).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Breakdown by source */}
      {Object.keys(bySource).length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(bySource)
            .sort((a, b) => b[1] - a[1])
            .map(([source, total]) => (
              <div
                key={source}
                className="flex items-center justify-between p-4 rounded-lg border bg-card"
                data-testid={`card-source-${source}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: SOURCE_COLORS[source] ?? "#64748b" }}
                  />
                  <span className="font-medium text-sm">{source}</span>
                </div>
                <span className="font-semibold tabular-nums">{formatAmount(total)}</span>
              </div>
            ))}
        </div>
      )}

      {/* Transaction list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Income Entries</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Note</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : incomeList?.data && incomeList.data.length > 0 ? (
                incomeList.data.map((entry) => (
                  <TableRow key={entry.id} data-testid={`row-income-${entry.id}`}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {format(new Date(entry.date), "MMM dd, yyyy")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: SOURCE_COLORS[entry.source] ?? "#64748b" }}
                        />
                        <Badge variant="secondary" className="font-normal">
                          {entry.source}
                        </Badge>
                        {entry.isRecurring && (
                          <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[180px] truncate">
                      {entry.description || "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      +{formatAmount(entry.amount)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(entry.id)}
                        disabled={deleteIncome.isPending}
                        data-testid={`button-delete-income-${entry.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-36 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <TrendingUp className="h-8 w-8 opacity-40" />
                      <p className="font-medium">No income logged for this month</p>
                      <p className="text-sm">Click "Log Income" to record your first entry.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddIncomeDialog open={isAddOpen} onClose={() => setIsAddOpen(false)} />
    </div>
  );
}
