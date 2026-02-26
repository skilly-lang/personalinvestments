"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StreakBadge } from "@/components/research/streak-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Archive, Calendar } from "lucide-react";

interface ArchivedTicker {
  symbol: string;
  streakMonths: number;
  writeUpStatus: string;
  tldr: string | null;
}

interface ArchivedMonth {
  id: string;
  monthKey: string;
  archivedAt: string;
  tickerCount: number;
  tickers: ArchivedTicker[];
}

export default function ArchivePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["archive"],
    queryFn: async () => {
      const res = await fetch("/api/archive");
      if (!res.ok) throw new Error("Failed to fetch archive");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Research Archive</h1>
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-[200px]" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Research Archive</h1>
        <p className="text-destructive">Error: {(error as Error).message}</p>
      </div>
    );
  }

  const months: ArchivedMonth[] = data?.months ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Archive className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">Research Archive</h1>
      </div>

      {months.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
            <Archive className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="mt-4 text-lg font-medium">No archived months yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Past months will appear here when they are archived.
          </p>
        </div>
      ) : (
        months.map((month) => (
          <Card key={month.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {month.monthKey}
                </CardTitle>
                <Badge variant="secondary">
                  {month.tickerCount} tickers
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Archived: {new Date(month.archivedAt).toLocaleDateString()}
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {month.tickers.map((ticker) => (
                  <div
                    key={ticker.symbol}
                    className="flex items-start gap-3 rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">{ticker.symbol}</span>
                      <StreakBadge months={ticker.streakMonths} />
                      <Badge
                        variant={
                          ticker.writeUpStatus === "complete" ? "success" : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {ticker.writeUpStatus}
                      </Badge>
                    </div>
                    {ticker.tldr && (
                      <p className="flex-1 text-sm text-muted-foreground line-clamp-2">
                        {ticker.tldr}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
