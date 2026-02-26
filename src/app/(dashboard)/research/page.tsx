"use client";

import { useState, useMemo } from "react";
import {
  useActiveMonth,
  useAddTicker,
  useRemoveTicker,
  useTriggerAnalysis,
  useDiscoverStocks,
} from "@/hooks/useActiveMonth";
import { TickerCard } from "@/components/research/ticker-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain, Plus, PlayCircle, RefreshCw, Sparkles, Loader2 } from "lucide-react";

export default function ResearchPage() {
  const [newSymbol, setNewSymbol] = useState("");

  // Compute whether any tickers are running/pending for auto-polling
  const [pollingEnabled, setPollingEnabled] = useState(false);
  const { data, isLoading, error, refetch } = useActiveMonth(pollingEnabled);

  const addTicker = useAddTicker();
  const removeTicker = useRemoveTicker();
  const triggerAnalysis = useTriggerAnalysis();
  const discoverStocks = useDiscoverStocks();

  const tickers = useMemo(() => data?.tickers ?? [], [data?.tickers]);
  const month = data?.month;

  const completeCount = tickers.filter((t) => t.writeUp?.status === "complete").length;
  const runningCount = tickers.filter(
    (t) => t.writeUp?.status === "running" || t.writeUp?.status === "pending"
  ).length;

  // Enable polling when there are running tickers
  const shouldPoll = runningCount > 0;
  if (shouldPoll !== pollingEnabled) {
    setPollingEnabled(shouldPoll);
  }

  const handleAddTicker = () => {
    if (!newSymbol.trim()) return;
    addTicker.mutate(newSymbol.trim(), {
      onSuccess: () => setNewSymbol(""),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleAddTicker();
  };

  const handleDiscover = () => {
    discoverStocks.mutate(undefined, {
      onSuccess: () => {
        setPollingEnabled(true);
      },
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Research Desk</h1>
        <Skeleton className="h-10 w-80" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Research Desk</h1>
        <p className="text-destructive">Error: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">AI Research Desk</h1>
          {month && (
            <Badge variant="outline" className="text-sm">
              {month.monthKey}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {tickers.length > 0 && (
            <Badge variant="secondary">
              {completeCount}/{tickers.length} analyzed
            </Badge>
          )}
          {runningCount > 0 && (
            <Badge variant="outline" className="animate-pulse">
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
              {runningCount} analyzing...
            </Badge>
          )}
          <Button variant="ghost" size="icon" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={handleDiscover}
          disabled={discoverStocks.isPending || runningCount > 0}
          className="hover:shadow-md hover:shadow-ring/10"
        >
          {discoverStocks.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              AI is discovering stocks...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Discover &amp; Research
            </>
          )}
        </Button>

        <div className="flex gap-2">
          <Input
            placeholder="Or add a ticker (e.g., AAPL)"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            className="max-w-[200px] font-mono"
            disabled={tickers.length >= 10}
          />
          <Button
            variant="outline"
            onClick={handleAddTicker}
            disabled={!newSymbol.trim() || tickers.length >= 10 || addTicker.isPending}
          >
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>

        {tickers.length > 0 && (
          <Button
            variant="secondary"
            onClick={() => triggerAnalysis.mutate({ analyzeAll: true })}
            disabled={triggerAnalysis.isPending || runningCount > 0}
          >
            <PlayCircle className="mr-1 h-4 w-4" /> Analyze All
          </Button>
        )}
      </div>

      {addTicker.isError && (
        <p className="text-sm text-destructive">{addTicker.error.message}</p>
      )}
      {discoverStocks.isError && (
        <p className="text-sm text-destructive">{discoverStocks.error.message}</p>
      )}
      {discoverStocks.isSuccess && (
        <p className="text-sm text-success">
          Discovered {discoverStocks.data.discovered} stocks. Analysis running in background...
        </p>
      )}

      {/* Ticker Grid */}
      {tickers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ring/10">
            <Sparkles className="h-8 w-8 text-ring" />
          </div>
          <p className="mt-4 text-lg font-medium">Ready to discover</p>
          <p className="mt-1 text-sm text-muted-foreground text-center max-w-md">
            Click &quot;Discover &amp; Research&quot; to let AI find and analyze stocks for you,
            or manually add tickers above.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tickers.map((ticker) => (
            <TickerCard
              key={ticker.id}
              ticker={ticker}
              onAnalyze={(id) => triggerAnalysis.mutate({ tickerId: id })}
              onRemove={(id) => removeTicker.mutate(id)}
              isAnalyzing={triggerAnalysis.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
