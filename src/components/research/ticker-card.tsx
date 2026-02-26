"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StreakBadge } from "./streak-badge";
import { cn } from "@/lib/utils";
import { Loader2, PlayCircle, Trash2, CheckCircle, AlertCircle, Clock } from "lucide-react";

interface TickerCardProps {
  ticker: {
    id: string;
    symbol: string;
    streakMonths: number;
    writeUp: {
      id: string;
      status: string;
      tldr: string | null;
    } | null;
  };
  onAnalyze: (tickerId: string) => void;
  onRemove: (tickerId: string) => void;
  isAnalyzing: boolean;
}

const statusBorderColor: Record<string, string> = {
  complete: "border-t-2 border-t-success",
  running: "border-t-2 border-t-ring",
  failed: "border-t-2 border-t-destructive",
  pending: "border-t-2 border-t-muted",
};

export function TickerCard({ ticker, onAnalyze, onRemove, isAnalyzing }: TickerCardProps) {
  const status = ticker.writeUp?.status ?? "pending";

  const statusConfig = {
    pending: { icon: Clock, color: "text-muted-foreground", label: "Pending" },
    running: { icon: Loader2, color: "text-ring", label: "Analyzing..." },
    complete: { icon: CheckCircle, color: "text-success", label: "Complete" },
    failed: { icon: AlertCircle, color: "text-destructive", label: "Failed" },
  }[status] ?? { icon: Clock, color: "text-muted-foreground", label: "Unknown" };

  const StatusIcon = statusConfig.icon;

  return (
    <Card
      className={cn(
        "hover:shadow-lg hover:border-ring/30 hover:-translate-y-0.5",
        statusBorderColor[status] ?? ""
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-xl font-mono">{ticker.symbol}</CardTitle>
            <StreakBadge months={ticker.streakMonths} />
          </div>
          <div className="flex items-center gap-1">
            <StatusIcon
              className={cn(
                "h-4 w-4",
                statusConfig.color,
                status === "running" && "animate-spin"
              )}
            />
            <span className={cn("text-xs", statusConfig.color)}>{statusConfig.label}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {status === "complete" && ticker.writeUp?.tldr ? (
          <p className="mb-3 text-sm text-muted-foreground line-clamp-3">
            {ticker.writeUp.tldr}
          </p>
        ) : status === "running" ? (
          <div className="mb-3 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
          </div>
        ) : (
          <p className="mb-3 text-sm text-muted-foreground italic">
            No analysis yet. Click analyze to start.
          </p>
        )}

        <div className="flex items-center gap-2">
          {status === "complete" ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/research/${ticker.symbol}`}>View Analysis</Link>
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              onClick={() => onAnalyze(ticker.id)}
              disabled={isAnalyzing || status === "running"}
            >
              {status === "running" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlayCircle className="h-4 w-4" />
              )}
              {status === "failed" ? "Retry" : "Analyze"}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(ticker.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
