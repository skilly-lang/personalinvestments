"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StreakBadge } from "./streak-badge";
import { TrendingUp, TrendingDown, FileText, Clock } from "lucide-react";

interface WriteUpData {
  id: string;
  status: string;
  bullCase: string | null;
  bearCase: string | null;
  tldr: string | null;
  fullMarkdown: string | null;
  llmModelUsed: string | null;
  llmTokensUsed: number | null;
  generationDurationMs: number | null;
  createdAt: string;
  updatedAt: string;
}

interface AnalystWriteUpProps {
  symbol: string;
  streakMonths: number;
  writeUp: WriteUpData;
}

export function AnalystWriteUp({ symbol, streakMonths, writeUp }: AnalystWriteUpProps) {
  if (writeUp.status !== "complete") {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Analysis not yet available.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold font-mono tracking-tight">{symbol}</h1>
        <StreakBadge months={streakMonths} />
        {writeUp.generationDurationMs && (
          <Badge variant="outline" className="ml-auto">
            <Clock className="mr-1 h-3 w-3" />
            {(writeUp.generationDurationMs / 1000).toFixed(1)}s
          </Badge>
        )}
      </div>

      {/* TL;DR */}
      <Card className="border-ring/30 bg-ring/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-ring">TL;DR</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{writeUp.tldr}</p>
        </CardContent>
      </Card>

      {/* Bull/Bear Tabs */}
      <Tabs defaultValue="bull" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="bull" className="gap-1">
            <TrendingUp className="h-4 w-4 text-success" /> Bull Case
          </TabsTrigger>
          <TabsTrigger value="bear" className="gap-1">
            <TrendingDown className="h-4 w-4 text-destructive" /> Bear Case
          </TabsTrigger>
        </TabsList>
        <TabsContent value="bull">
          <Card className="border-t-2 border-t-success">
            <CardContent className="pt-6">
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                {writeUp.bullCase}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="bear">
          <Card className="border-t-2 border-t-destructive">
            <CardContent className="pt-6">
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                {writeUp.bearCase}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Full Analysis */}
      {writeUp.fullMarkdown && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4" /> Full Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
              {writeUp.fullMarkdown}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Meta */}
      <p className="text-xs text-muted-foreground text-right">
        Model: {writeUp.llmModelUsed} | Tokens: {writeUp.llmTokensUsed?.toLocaleString()} |
        Generated: {new Date(writeUp.updatedAt).toLocaleString()}
      </p>
    </div>
  );
}
