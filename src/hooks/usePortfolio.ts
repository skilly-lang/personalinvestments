"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface Holding {
  id: string;
  symbol: string;
  description: string | null;
  accountNumber: string | null;
  accountType: string | null;
  quantity: string;
  lastPrice: string | null;
  lastPriceChange: string | null;
  currentValue: string;
  todayGainLoss: string | null;
  todayGainPct: string | null;
  totalGainLoss: string | null;
  totalGainPct: string | null;
  costBasisTotal: string | null;
  avgCostBasis: string | null;
  assetType: string | null;
}

interface PortfolioData {
  holdings: Holding[];
  batch: {
    id: string;
    fileName: string;
    importedAt: string;
    totalValue: string;
    cashBalance: string;
    holdingCount: number;
    warnings: string[];
  } | null;
  totalValue: number;
  cashBalance: number;
}

export function usePortfolio() {
  return useQuery<PortfolioData>({
    queryKey: ["portfolio", "holdings"],
    queryFn: async () => {
      const res = await fetch("/api/portfolio/holdings");
      if (!res.ok) throw new Error("Failed to fetch holdings");
      return res.json();
    },
  });
}

export function useImportPortfolio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/portfolio/import", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Import failed");
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
  });
}
