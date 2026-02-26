"use client";

import { usePortfolio } from "@/hooks/usePortfolio";
import { PortfolioSummary } from "@/components/portfolio/portfolio-summary";
import { HoldingsTable } from "@/components/portfolio/holdings-table";
import { Skeleton } from "@/components/ui/skeleton";

export default function PortfolioPage() {
  const { data, isLoading, error } = usePortfolio();

  if (isLoading) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border/60 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </div>
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-border/60 overflow-hidden">
          <div className="bg-muted/30 px-4 py-3 flex gap-8">
            {[...Array(7)].map((_, i) => (
              <Skeleton key={i} className="h-3 w-16" />
            ))}
          </div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="border-t px-4 py-3.5 flex gap-8">
              {[...Array(7)].map((_, j) => (
                <Skeleton key={j} className="h-4 w-16" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>
        <p className="text-destructive">Error: {error.message}</p>
      </div>
    );
  }

  const holdings = data?.holdings ?? [];
  const totalGainLoss = holdings.reduce(
    (sum, h) => sum + Number(h.totalGainLoss ?? 0),
    0
  );

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>

      <PortfolioSummary
        totalValue={data?.totalValue ?? 0}
        cashBalance={data?.cashBalance ?? 0}
        holdingCount={holdings.length}
        totalGainLoss={totalGainLoss}
        lastImport={data?.batch?.importedAt ?? null}
      />

      <HoldingsTable data={holdings} />
    </div>
  );
}
