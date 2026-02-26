"use client";

import { create } from "zustand";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface AllocationState {
  totalInvestment: number;
  etfPct: number;
  stockAllocations: Record<string, number>; // symbol → % of stocks slice
  lockedTickers: Set<string>;

  // Actions
  setTotalInvestment: (amount: number) => void;
  setEtfPct: (pct: number) => void;
  setTickerPct: (symbol: string, pct: number) => void;
  toggleLock: (symbol: string) => void;
  equalize: () => void;
  initializeFromTickers: (symbols: string[]) => void;

  // Derived
  stocksPct: () => number;
  etfDollars: () => number;
  stocksDollars: () => number;
  tickerDollars: (symbol: string) => number;
  isValid: () => boolean;
  totalStockPct: () => number;
}

export const useAllocationStore = create<AllocationState>((set, get) => ({
  totalInvestment: 2000,
  etfPct: 50,
  stockAllocations: {},
  lockedTickers: new Set<string>(),

  setTotalInvestment: (amount) => set({ totalInvestment: amount }),

  setEtfPct: (pct) => set({ etfPct: Math.min(100, Math.max(0, pct)) }),

  setTickerPct: (symbol, pct) => {
    const state = get();
    const newAllocations = { ...state.stockAllocations };
    const oldPct = newAllocations[symbol] ?? 0;
    const delta = pct - oldPct;

    newAllocations[symbol] = Math.max(0, Math.min(100, pct));

    // Proportionally adjust unlocked tickers
    const unlockedSymbols = Object.keys(newAllocations).filter(
      (s) => s !== symbol && !state.lockedTickers.has(s)
    );

    if (unlockedSymbols.length > 0 && delta !== 0) {
      const totalUnlocked = unlockedSymbols.reduce(
        (sum, s) => sum + (newAllocations[s] ?? 0),
        0
      );

      if (totalUnlocked > 0) {
        for (const s of unlockedSymbols) {
          const ratio = (newAllocations[s] ?? 0) / totalUnlocked;
          newAllocations[s] = Math.max(0, (newAllocations[s] ?? 0) - delta * ratio);
        }
      }
    }

    set({ stockAllocations: newAllocations });
  },

  toggleLock: (symbol) => {
    const state = get();
    const newLocked = new Set(state.lockedTickers);
    if (newLocked.has(symbol)) {
      newLocked.delete(symbol);
    } else {
      newLocked.add(symbol);
    }
    set({ lockedTickers: newLocked });
  },

  equalize: () => {
    const state = get();
    const symbols = Object.keys(state.stockAllocations);
    if (symbols.length === 0) return;
    const equal = 100 / symbols.length;
    const newAllocations: Record<string, number> = {};
    for (const s of symbols) {
      newAllocations[s] = equal;
    }
    set({ stockAllocations: newAllocations, lockedTickers: new Set() });
  },

  initializeFromTickers: (symbols) => {
    const state = get();
    const existing = state.stockAllocations;
    const newAllocations: Record<string, number> = {};
    const equal = symbols.length > 0 ? 100 / symbols.length : 0;

    for (const s of symbols) {
      newAllocations[s] = existing[s] ?? equal;
    }
    set({ stockAllocations: newAllocations });
  },

  // Derived values
  stocksPct: () => 100 - get().etfPct,
  etfDollars: () => (get().totalInvestment * get().etfPct) / 100,
  stocksDollars: () => (get().totalInvestment * (100 - get().etfPct)) / 100,
  tickerDollars: (symbol) => {
    const state = get();
    const stocksTotal = (state.totalInvestment * (100 - state.etfPct)) / 100;
    return (stocksTotal * (state.stockAllocations[symbol] ?? 0)) / 100;
  },
  isValid: () => {
    const state = get();
    const total = Object.values(state.stockAllocations).reduce((s, v) => s + v, 0);
    return Math.abs(total - 100) <= 0.5;
  },
  totalStockPct: () => {
    return Object.values(get().stockAllocations).reduce((s, v) => s + v, 0);
  },
}));

// React Query hook for loading/saving allocation plan from API
export function useAllocationPlan() {
  return useQuery({
    queryKey: ["allocation"],
    queryFn: async () => {
      const res = await fetch("/api/allocation");
      if (!res.ok) throw new Error("Failed to fetch allocation");
      return res.json();
    },
  });
}

export function useSaveAllocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      totalInvestment: number;
      etfPct: number;
      stocksPct: number;
      stockAllocations: Record<string, number>;
    }) => {
      const res = await fetch("/api/allocation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save allocation");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allocation"] });
    },
  });
}
