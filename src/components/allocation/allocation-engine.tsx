"use client";

import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useAllocationStore, useSaveAllocation } from "@/hooks/useAllocation";
import { formatCurrency } from "@/lib/utils";
import { Lock, Unlock, Save, Equal, DollarSign, PieChart } from "lucide-react";

interface AllocationEngineProps {
  tickers: string[];
}

export function AllocationEngine({ tickers }: AllocationEngineProps) {
  const store = useAllocationStore();
  const saveMutation = useSaveAllocation();

  useEffect(() => {
    store.initializeFromTickers(tickers);
  }, [tickers]); // eslint-disable-line react-hooks/exhaustive-deps

  const stocksPct = store.stocksPct();
  const etfDollars = store.etfDollars();
  const stocksDollars = store.stocksDollars();
  const totalStockPct = store.totalStockPct();
  const isValid = store.isValid();

  const handleSave = () => {
    saveMutation.mutate({
      totalInvestment: store.totalInvestment,
      etfPct: store.etfPct,
      stocksPct: stocksPct,
      stockAllocations: store.stockAllocations,
    });
  };

  return (
    <div className="space-y-6">
      {/* Total Investment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" /> Monthly Investment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold">$</span>
            <Input
              type="number"
              value={store.totalInvestment}
              onChange={(e) => store.setTotalInvestment(Number(e.target.value))}
              className="max-w-[200px] text-2xl font-bold"
              min={0}
              step={100}
            />
          </div>
        </CardContent>
      </Card>

      {/* Master ETF vs Stocks Split */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5" /> ETF vs. Individual Stocks
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span>
              Core ETF Strategy:{" "}
              <span className="font-bold">{store.etfPct.toFixed(1)}%</span>
              <span className="ml-2 text-muted-foreground">({formatCurrency(etfDollars)})</span>
            </span>
            <span>
              Individual Stocks:{" "}
              <span className="font-bold">{stocksPct.toFixed(1)}%</span>
              <span className="ml-2 text-muted-foreground">({formatCurrency(stocksDollars)})</span>
            </span>
          </div>
          <Slider
            value={[store.etfPct]}
            onValueChange={([val]) => store.setEtfPct(val)}
            min={0}
            max={100}
            step={0.5}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>100% ETF</span>
            <span>100% Stocks</span>
          </div>
        </CardContent>
      </Card>

      {/* Individual Stock Allocation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Stock Allocations</CardTitle>
            <div className="flex items-center gap-2">
              {!isValid && (
                <Badge variant="destructive">
                  {(totalStockPct - 100).toFixed(1)}% {totalStockPct > 100 ? "over" : "under"}
                </Badge>
              )}
              {isValid && <Badge variant="success">Valid</Badge>}
              <Button variant="outline" size="sm" onClick={store.equalize}>
                <Equal className="mr-1 h-4 w-4" /> Equalize
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {tickers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                <PieChart className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Add tickers in the Research tab to allocate capital.
              </p>
            </div>
          ) : (
            tickers.map((symbol) => {
              const pct = store.stockAllocations[symbol] ?? 0;
              const dollars = store.tickerDollars(symbol);
              const isLocked = store.lockedTickers.has(symbol);

              return (
                <div key={symbol} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold w-12">{symbol}</span>
                      <button
                        onClick={() => store.toggleLock(symbol)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {isLocked ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <Unlock className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="font-mono w-12 text-right">
                        {pct.toFixed(1)}%
                      </span>
                      <span className="text-muted-foreground w-24 text-right">
                        {formatCurrency(dollars)}
                      </span>
                    </div>
                  </div>
                  <Slider
                    value={[pct]}
                    onValueChange={([val]) => store.setTickerPct(symbol, val)}
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={isLocked}
                    className={isLocked ? "opacity-50" : ""}
                  />
                </div>
              );
            })
          )}

          <Separator />

          {/* Summary */}
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Total Stock Allocation</span>
            <span className={!isValid ? "text-destructive" : ""}>
              {totalStockPct.toFixed(1)}% / 100%
            </span>
          </div>

          <Button
            onClick={handleSave}
            disabled={!isValid || saveMutation.isPending}
            className="w-full hover:shadow-md hover:shadow-ring/10"
          >
            <Save className="mr-2 h-4 w-4" />
            {saveMutation.isPending ? "Saving..." : "Save Allocation Plan"}
          </Button>

          {saveMutation.isSuccess && (
            <p className="text-center text-xs text-success">Allocation saved.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
