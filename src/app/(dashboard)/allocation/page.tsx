"use client";

import { useActiveMonth } from "@/hooks/useActiveMonth";
import { AllocationEngine } from "@/components/allocation/allocation-engine";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart } from "lucide-react";

export default function AllocationPage() {
  const { data, isLoading, error } = useActiveMonth();

  if (isLoading) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Capital Allocation</h1>
        <div className="rounded-xl border border-border/60 p-6 space-y-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-full" />
          <div className="flex gap-4">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
        <div className="rounded-xl border border-border/60 p-6 space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Capital Allocation</h1>
        <p className="text-destructive">Error: {error.message}</p>
      </div>
    );
  }

  const tickers = data?.tickers?.map((t) => t.symbol) ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <PieChart className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">Capital Allocation Engine</h1>
      </div>

      <AllocationEngine tickers={tickers} />
    </div>
  );
}
