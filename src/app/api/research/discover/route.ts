import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { researchMonths, researchTickers, analystWriteUps } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { currentMonthKey } from "@/lib/utils";
import { discoverStocks } from "@/lib/agents/stock-discoverer";
import { analyzeTickersBatch } from "@/lib/agents/research-pipeline";

// POST: Discover stocks via AI, insert them, and kick off analysis
export async function POST() {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const monthKey = currentMonthKey();

    // Ensure an active research month exists
    let activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
      with: { tickers: true },
    });

    if (!activeMonth) {
      const [created] = await db
        .insert(researchMonths)
        .values({ monthKey, status: "active" })
        .returning();
      activeMonth = { ...created, tickers: [] };
    }

    const existingSymbols = activeMonth.tickers.map((t) => t.symbol);

    // Ask Claude to discover stocks
    const discovery = await discoverStocks(existingSymbols);

    if (discovery.stocks.length === 0) {
      return NextResponse.json(
        { error: "AI could not discover any valid tickers" },
        { status: 500 }
      );
    }

    // Insert discovered tickers + create pending write-ups
    const insertedTickers: Array<{ id: string; symbol: string }> = [];

    for (const stock of discovery.stocks) {
      // Skip if already in this month
      if (existingSymbols.includes(stock.symbol)) continue;

      const [ticker] = await db
        .insert(researchTickers)
        .values({
          researchMonthId: activeMonth.id,
          symbol: stock.symbol,
        })
        .returning();

      await db.insert(analystWriteUps).values({
        researchTickerId: ticker.id,
        symbol: stock.symbol,
        monthKey: activeMonth.monthKey,
        status: "pending",
      });

      insertedTickers.push({ id: ticker.id, symbol: stock.symbol });
    }

    // Fire-and-forget: analyze all new tickers in background
    if (insertedTickers.length > 0) {
      analyzeTickersBatch(
        insertedTickers.map((t) => ({
          tickerId: t.id,
          symbol: t.symbol,
          monthKey: activeMonth.monthKey,
        }))
      ).catch((err) => {
        console.error("Background analysis batch error:", err);
      });
    }

    return NextResponse.json({
      discovered: insertedTickers.length,
      tickers: insertedTickers.map((t) => t.symbol),
      themes: discovery.themesSummary,
    });
  } catch (error) {
    console.error("Discovery error:", error);
    return NextResponse.json(
      { error: "Failed to discover stocks" },
      { status: 500 }
    );
  }
}
