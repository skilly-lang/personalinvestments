"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { DollarSign, Briefcase, TrendingUp, Banknote } from "lucide-react";

interface PortfolioSummaryProps {
  totalValue: number;
  cashBalance: number;
  holdingCount: number;
  totalGainLoss: number;
  lastImport: string | null;
}

export function PortfolioSummary({
  totalValue,
  cashBalance,
  holdingCount,
  totalGainLoss,
  lastImport,
}: PortfolioSummaryProps) {
  const investedValue = totalValue - cashBalance;
  const isPositive = totalGainLoss >= 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="hover:shadow-md hover:-translate-y-0.5">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Value</CardTitle>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ring/10">
            <DollarSign className="h-4 w-4 text-ring" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight">{formatCurrency(totalValue)}</div>
          <p className="text-xs text-muted-foreground">
            {lastImport ? `Last import: ${new Date(lastImport).toLocaleDateString()}` : "No data imported"}
          </p>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md hover:-translate-y-0.5">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Invested</CardTitle>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-chart-1/10">
            <Briefcase className="h-4 w-4 text-chart-1" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight">{formatCurrency(investedValue)}</div>
          <p className="text-xs text-muted-foreground">{holdingCount} positions</p>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md hover:-translate-y-0.5">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Gain/Loss</CardTitle>
          <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${isPositive ? "bg-success/10" : "bg-destructive/10"}`}>
            <TrendingUp className={`h-4 w-4 ${isPositive ? "text-success" : "text-destructive"}`} />
          </div>
        </CardHeader>
        <CardContent>
          <div className={`text-3xl font-bold tracking-tight ${isPositive ? "text-gain" : "text-loss"}`}>
            {isPositive ? "+" : ""}
            {formatCurrency(totalGainLoss)}
          </div>
          <p className="text-xs text-muted-foreground">Unrealized P&amp;L</p>
        </CardContent>
      </Card>

      <Card className="hover:shadow-md hover:-translate-y-0.5">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Cash Balance</CardTitle>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/10">
            <Banknote className="h-4 w-4 text-warning" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight">{formatCurrency(cashBalance)}</div>
          <p className="text-xs text-muted-foreground">Available to deploy</p>
        </CardContent>
      </Card>
    </div>
  );
}
