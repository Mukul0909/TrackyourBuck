import React from "react";
import { useTheme } from "@/components/theme-provider";
import { useCurrency } from "@/components/currency-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Download, Upload, Moon, Sun, Monitor, Trash2 } from "lucide-react";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { currency, setCurrency } = useCurrency();

  const handleExportCSV = () => {
    window.location.href = "/api/export/csv";
  };

  const handleExportExcel = () => {
    window.location.href = "/api/export/excel";
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Manage your app preferences and data.</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Customize how Spendly looks.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label>Theme</Label>
              <div className="flex flex-wrap gap-3">
                <Button 
                  variant={theme === "light" ? "default" : "outline"} 
                  className="justify-start w-32"
                  onClick={() => setTheme("light")}
                >
                  <Sun className="h-4 w-4 mr-2" />
                  Light
                </Button>
                <Button 
                  variant={theme === "dark" ? "default" : "outline"} 
                  className="justify-start w-32"
                  onClick={() => setTheme("dark")}
                >
                  <Moon className="h-4 w-4 mr-2" />
                  Dark
                </Button>
                <Button 
                  variant={theme === "system" ? "default" : "outline"} 
                  className="justify-start w-32"
                  onClick={() => setTheme("system")}
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  System
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Regional</CardTitle>
            <CardDescription>Set your currency and formatting preferences.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-w-xs">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">₹ Indian Rupee (INR)</SelectItem>
                  <SelectItem value="USD">$ US Dollar (USD)</SelectItem>
                  <SelectItem value="EUR">€ Euro (EUR)</SelectItem>
                  <SelectItem value="GBP">£ British Pound (GBP)</SelectItem>
                  <SelectItem value="JPY">¥ Japanese Yen (JPY)</SelectItem>
                  <SelectItem value="AUD">¥ Australian Dollar (AUD)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2 max-w-xs">
              <Label>First Day of Month</Label>
              <Select defaultValue="1">
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1st of the month</SelectItem>
                  <SelectItem value="last">Last day of month</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                When does your monthly budget reset?
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Management</CardTitle>
            <CardDescription>Export your data for backup or analysis.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={handleExportCSV} variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export as CSV
              </Button>
              <Button onClick={handleExportExcel} variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export as Excel
              </Button>
            </div>
            
            <div className="pt-4 border-t">
              <h4 className="text-sm font-medium text-destructive mb-2">Danger Zone</h4>
              <Button variant="destructive" className="gap-2">
                <Trash2 className="h-4 w-4" />
                Reset All Data
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                This will permanently delete all your transactions, budgets, and custom categories.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}