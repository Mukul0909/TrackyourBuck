import { useState } from "react";
import {
  useGetRecurringPatterns,
  useUpdateTransaction,
  getGetRecurringPatternsQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { useCurrency } from "@/components/currency-provider";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, CheckCircle2, AlertCircle, TrendingUp, Calendar } from "lucide-react";

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  if (pct >= 80) return <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0">{pct}% confidence</Badge>;
  if (pct >= 50) return <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0">{pct}% confidence</Badge>;
  return <Badge className="bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-0">{pct}% confidence</Badge>;
}

export default function Recurring() {
  const { data: patterns, isLoading, refetch } = useGetRecurringPatterns(
    {},
    { query: { queryKey: getGetRecurringPatternsQueryKey({}) } }
  );
  const updateTx = useUpdateTransaction();
  const queryClient = useQueryClient();
  const { formatAmount } = useCurrency();
  const { toast } = useToast();
  const [marking, setMarking] = useState<number | null>(null);

  const handleMarkAll = async (transactionIds: number[], asRecurring: boolean, patternIndex: number) => {
    setMarking(patternIndex);
    try {
      await Promise.all(
        transactionIds.map((id) =>
          updateTx.mutateAsync({ id, data: { isRecurring: asRecurring } })
        )
      );
      toast({
        title: asRecurring ? "Marked as recurring" : "Unmarked as recurring",
        description: `Updated ${transactionIds.length} transaction${transactionIds.length !== 1 ? "s" : ""}.`,
      });
      queryClient.invalidateQueries({ queryKey: getGetRecurringPatternsQueryKey({}) });
      queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to update transactions." });
    } finally {
      setMarking(null);
    }
  };

  const detected = patterns?.filter((p) => !p.allMarkedRecurring) ?? [];
  const confirmed = patterns?.filter((p) => p.allMarkedRecurring) ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Recurring Expenses</h2>
          <p className="text-muted-foreground">
            Patterns detected from your transaction history. Mark them to track automatically.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} data-testid="button-refresh-patterns">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : patterns?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-3">
            <TrendingUp className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-muted-foreground font-medium">No recurring patterns detected yet</p>
            <p className="text-sm text-muted-foreground max-w-xs">
              Add expenses across a few months and Spendly will automatically spot your recurring costs.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Detected patterns (not yet marked) */}
          {detected.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                <h3 className="font-semibold text-lg">Detected Patterns</h3>
                <Badge variant="secondary">{detected.length}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {detected.map((pattern, i) => (
                  <Card
                    key={`${pattern.category}-${i}`}
                    className="group border-border hover:border-primary/30 hover:shadow-sm transition-all"
                    data-testid={`card-pattern-${i}`}
                  >
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                            style={{ backgroundColor: `${pattern.color}20` }}
                          >
                            {pattern.icon}
                          </span>
                          <div>
                            <p className="font-semibold text-sm leading-tight">{pattern.category}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {pattern.occurrences} occurrence{pattern.occurrences !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                        <ConfidenceBadge confidence={pattern.confidence} />
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold tabular-nums">
                          {formatAmount(pattern.typicalAmount)}
                        </span>
                        <span className="text-xs text-muted-foreground">/mo approx.</span>
                      </div>

                      {pattern.descriptions.length > 0 && (
                        <p className="text-xs text-muted-foreground truncate">
                          {pattern.descriptions.join(" · ")}
                        </p>
                      )}

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {pattern.monthsSeen.map((m) => (
                          <span key={m} className="text-[11px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                            {m}
                          </span>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => handleMarkAll(pattern.transactionIds, true, i)}
                        disabled={marking === i}
                        data-testid={`button-mark-recurring-${i}`}
                      >
                        {marking === i ? (
                          <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 mr-2" />
                        )}
                        Mark as Recurring
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Confirmed recurring */}
          {confirmed.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <h3 className="font-semibold text-lg">Confirmed Recurring</h3>
                <Badge variant="secondary">{confirmed.length}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {confirmed.map((pattern, i) => (
                  <Card
                    key={`confirmed-${pattern.category}-${i}`}
                    className="border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/20"
                    data-testid={`card-confirmed-${i}`}
                  >
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                            style={{ backgroundColor: `${pattern.color}20` }}
                          >
                            {pattern.icon}
                          </span>
                          <div>
                            <p className="font-semibold text-sm leading-tight">{pattern.category}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {pattern.occurrences} occurrence{pattern.occurrences !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border-0">
                          Recurring
                        </Badge>
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold tabular-nums">
                          {formatAmount(pattern.typicalAmount)}
                        </span>
                        <span className="text-xs text-muted-foreground">/mo approx.</span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {pattern.monthsSeen.map((m) => (
                          <span key={m} className="text-[11px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                            {m}
                          </span>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="w-full text-muted-foreground hover:text-destructive"
                        onClick={() => handleMarkAll(pattern.transactionIds, false, detected.length + i)}
                        disabled={marking === detected.length + i}
                        data-testid={`button-unmark-recurring-${i}`}
                      >
                        Remove recurring flag
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
