"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnalystWriteUp } from "@/components/research/analyst-writeup";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function TickerResearchPage({
  params,
}: {
  params: Promise<{ ticker: string }>;
}) {
  const { ticker } = use(params);

  const { data, isLoading, error } = useQuery({
    queryKey: ["research", "ticker", ticker],
    queryFn: async () => {
      const res = await fetch(`/api/research/${ticker}`);
      if (!res.ok) throw new Error("Failed to fetch analysis");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/research">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to Research Desk
        </Link>
      </Button>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[100px]" />
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[400px]" />
        </div>
      ) : error ? (
        <p className="text-destructive">Error: {(error as Error).message}</p>
      ) : data?.writeUp ? (
        <AnalystWriteUp
          symbol={data.ticker.symbol}
          streakMonths={data.ticker.streakMonths}
          writeUp={data.writeUp}
        />
      ) : (
        <p className="text-muted-foreground">No analysis available for {ticker.toUpperCase()}.</p>
      )}
    </div>
  );
}
