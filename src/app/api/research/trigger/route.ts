import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { researchTickers, analystWriteUps, researchMonths } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { analyzeTickerAsync, analyzeTickersBatch } from "@/lib/agents/research-pipeline";

// POST: Trigger AI analysis for a specific ticker or all tickers
export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const { tickerId, analyzeAll } = await req.json();

    if (analyzeAll) {
      const activeMonth = await db.query.researchMonths.findFirst({
        where: eq(researchMonths.status, "active"),
        with: {
          tickers: {
            with: { writeUp: true },
          },
        },
      });

      if (!activeMonth) {
        return NextResponse.json({ error: "No active research month" }, { status: 404 });
      }

      const pendingTickers = activeMonth.tickers.filter(
        (t) => !t.writeUp || t.writeUp.status === "pending" || t.writeUp.status === "failed"
      );

      const jobs = pendingTickers.map((t) => ({
        tickerId: t.id,
        symbol: t.symbol,
        monthKey: activeMonth.monthKey,
      }));

      if (jobs.length > 0) {
        analyzeTickersBatch(jobs).catch((err) => {
          console.error("Batch analysis error:", err);
        });
      }

      return NextResponse.json({
        triggered: jobs.length,
        tickers: pendingTickers.map((t) => t.symbol),
      });
    }

    if (!tickerId) {
      return NextResponse.json({ error: "tickerId is required" }, { status: 400 });
    }

    const ticker = await db.query.researchTickers.findFirst({
      where: eq(researchTickers.id, tickerId),
      with: { researchMonth: true },
    });

    if (!ticker) {
      return NextResponse.json({ error: "Ticker not found" }, { status: 404 });
    }

    await db
      .update(analystWriteUps)
      .set({ status: "pending", errorMessage: null, updatedAt: new Date() })
      .where(eq(analystWriteUps.researchTickerId, tickerId));

    analyzeTickerAsync({
      tickerId: ticker.id,
      symbol: ticker.symbol,
      monthKey: ticker.researchMonth.monthKey,
    }).catch((err) => {
      console.error("Single analysis error:", err);
    });

    return NextResponse.json({
      triggered: 1,
      tickers: [ticker.symbol],
    });
  } catch (error) {
    console.error("Trigger analysis error:", error);
    return NextResponse.json(
      { error: "Failed to trigger analysis" },
      { status: 500 }
    );
  }
}
