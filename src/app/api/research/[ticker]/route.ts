import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { researchTickers, researchMonths } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

// GET: Get the full write-up for a specific ticker
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const { ticker } = await params;
    const symbol = ticker.toUpperCase();

    // Find in active month first
    const activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
    });

    if (!activeMonth) {
      return NextResponse.json({ error: "No active research month" }, { status: 404 });
    }

    const researchTicker = await db.query.researchTickers.findFirst({
      where: and(
        eq(researchTickers.researchMonthId, activeMonth.id),
        eq(researchTickers.symbol, symbol)
      ),
      with: {
        writeUp: true,
      },
    });

    if (!researchTicker) {
      return NextResponse.json({ error: "Ticker not found in active month" }, { status: 404 });
    }

    return NextResponse.json({
      ticker: {
        id: researchTicker.id,
        symbol: researchTicker.symbol,
        streakMonths: researchTicker.streakMonths,
        addedAt: researchTicker.addedAt,
      },
      writeUp: researchTicker.writeUp,
      month: {
        id: activeMonth.id,
        monthKey: activeMonth.monthKey,
      },
    });
  } catch (error) {
    console.error("Fetch write-up error:", error);
    return NextResponse.json(
      { error: "Failed to fetch write-up" },
      { status: 500 }
    );
  }
}
