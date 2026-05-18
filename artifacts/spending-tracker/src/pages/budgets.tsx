import React, { useState } from "react";
import { useListBudgets, useCreateBudget, useListCategories, getListBudgetsQueryKey } from "@workspace/api-client-react";
import { useCurrency } from "@/components/currency-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function Budgets() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const { data: budgets, isLoading: isBudgetsLoading } = useListBudgets({ month: currentMonth });
  const { data: categories } = useListCategories();
  const createBudget = useCreateBudget();
  const queryClient = useQueryClient();
  const { formatAmount } = useCurrency();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("overall");

  const overallBudget = budgets?.find(b => !b.category);
  const categoryBudgets = budgets?.filter(b => b.category) || [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;

    createBudget.mutate(
      { 
        data: { 
          amount: Number(amount), 
          month: currentMonth,
          category: category === "overall" ? null : category 
        } 
      },
      {
        onSuccess: () => {
          toast({ title: "Budget set successfully" });
          queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() });
          setIsOpen(false);
          setAmount("");
          setCategory("overall");
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Budgets</h2>
          <p className="text-muted-foreground">Set limits and track your spending goals.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Set Budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Budget for {format(new Date(), "MMMM yyyy")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overall">Overall Monthly Budget</SelectItem>
                    {categories?.map(c => (
                      <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  placeholder="0.00" 
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={createBudget.isPending}>
                Save Budget
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isBudgetsLoading ? (
        <div className="h-40 flex items-center justify-center text-muted-foreground">
          Loading budgets...
        </div>
      ) : (
        <div className="grid gap-6">
          <Card className="border-primary/20 shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Overall Monthly Budget
                  </CardTitle>
                  <CardDescription>Your total spending limit for {format(new Date(), "MMMM yyyy")}</CardDescription>
                </div>
                {overallBudget && (
                  <div className="text-right">
                    <div className="text-2xl font-bold">{formatAmount(overallBudget.amount)}</div>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {overallBudget ? (
                <div className="space-y-2">
                  <Progress value={0} className="h-3" /> {/* We'd need actual spent data here */}
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>{formatAmount(0)} spent</span>
                    <span>{formatAmount(overallBudget.amount)} remaining</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-medium">No overall budget set</h3>
                  <p className="text-sm text-muted-foreground mb-4">Set a monthly limit to keep your spending in check.</p>
                  <Button variant="outline" onClick={() => { setCategory("overall"); setIsOpen(true); }}>
                    Set Monthly Budget
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {categoryBudgets.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Category Budgets</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {categoryBudgets.map(budget => {
                  const cat = categories?.find(c => c.name === budget.category);
                  return (
                    <Card key={budget.id}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base flex items-center gap-2">
                            <span>{cat?.icon || "📁"}</span>
                            {budget.category}
                          </CardTitle>
                          <div className="font-semibold">{formatAmount(budget.amount)}</div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <Progress value={0} className="h-2 mt-2" />
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}