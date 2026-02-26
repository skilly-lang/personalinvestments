"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface WriteUp {
  id: string;
  status: string;
  tldr: string | null;
  bullCase: string | null;
  bearCase: string | null;
}

interface ResearchTicker {
  id: string;
  symbol: string;
  addedAt: string;
  streakMonths: number;
  writeUp: WriteUp | null;
}

interface ResearchMonth {
  id: string;
  monthKey: string;
  status: string;
}

interface ResearchData {
  month: ResearchMonth;
  tickers: ResearchTicker[];
}

interface DiscoverResult {
  discovered: number;
  tickers: string[];
  themes: string;
}

export function useActiveMonth(hasRunningTickers = false) {
  return useQuery<ResearchData>({
    queryKey: ["research", "tickers"],
    queryFn: async () => {
      const res = await fetch("/api/research/tickers");
      if (!res.ok) throw new Error("Failed to fetch research data");
      return res.json();
    },
    // Poll every 5 seconds when tickers are being analyzed
    refetchInterval: hasRunningTickers ? 5000 : false,
  });
}

export function useAddTicker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (symbol: string) => {
      const res = await fetch("/api/research/tickers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add ticker");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research"] });
    },
  });
}

export function useRemoveTicker() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tickerId: string) => {
      const res = await fetch("/api/research/tickers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickerId }),
      });
      if (!res.ok) throw new Error("Failed to remove ticker");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research"] });
    },
  });
}

export function useTriggerAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tickerId?: string; analyzeAll?: boolean }) => {
      const res = await fetch("/api/research/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error("Failed to trigger analysis");
      return res.json();
    },
    onSuccess: () => {
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["research"] });
      }, 2000);
    },
  });
}

export function useDiscoverStocks() {
  const queryClient = useQueryClient();

  return useMutation<DiscoverResult>({
    mutationFn: async () => {
      const res = await fetch("/api/research/discover", {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to discover stocks");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research"] });
    },
  });
}
