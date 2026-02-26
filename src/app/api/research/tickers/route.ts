import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  researchMonths,
  researchTickers,
  analystWriteUps,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { currentMonthKey } from "@/lib/utils";

// GET: List tickers for the active month
export async function GET() {
  if (!db) {
    return NextResponse.json({
      month: { id: "", monthKey: currentMonthKey(), status: "active" },
      tickers: [],
    });
  }

  try {
    // Find or create the active month
    let activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
      with: {
        tickers: {
          with: {
            writeUp: true,
          },
        },
      },
    });

    if (!activeMonth) {
      const [created] = await db
        .insert(researchMonths)
        .values({
          monthKey: currentMonthKey(),
          status: "active",
        })
        .returning();

      activeMonth = { ...created, tickers: [] };
    }

    return NextResponse.json({
      month: {
        id: activeMonth.id,
        monthKey: activeMonth.monthKey,
        status: activeMonth.status,
      },
      tickers: activeMonth.tickers.map((t) => ({
        id: t.id,
        symbol: t.symbol,
        addedAt: t.addedAt,
        streakMonths: t.streakMonths,
        writeUp: t.writeUp
          ? {
              id: t.writeUp.id,
              status: t.writeUp.status,
              tldr: t.writeUp.tldr,
              bullCase: t.writeUp.bullCase,
              bearCase: t.writeUp.bearCase,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("Research tickers fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch research tickers" },
      { status: 500 }
    );
  }
}

// POST: Add a ticker to the active month's roster
export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const { symbol } = await req.json();

    if (!symbol || typeof symbol !== "string") {
      return NextResponse.json({ error: "Symbol is required" }, { status: 400 });
    }

    const cleanSymbol = symbol.trim().toUpperCase();

    // Find the active month
    let activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
      with: { tickers: true },
    });

    if (!activeMonth) {
      const [created] = await db
        .insert(researchMonths)
        .values({ monthKey: currentMonthKey(), status: "active" })
        .returning();
      activeMonth = { ...created, tickers: [] };
    }

    // Check for duplicates
    if (activeMonth.tickers.some((t) => t.symbol === cleanSymbol)) {
      return NextResponse.json(
        { error: `${cleanSymbol} is already in this month's roster` },
        { status: 409 }
      );
    }

    // Check 10-ticker limit
    if (activeMonth.tickers.length >= 10) {
      return NextResponse.json(
        { error: "Maximum 10 tickers per month" },
        { status: 400 }
      );
    }

    // Check for streak from previous archived month
    let streakMonths = 1;
    let previousTickerId: string | null = null;

    const previousMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "archived"),
      with: { tickers: true },
      orderBy: (rm, { desc }) => [desc(rm.createdAt)],
    });

    if (previousMonth) {
      const prevTicker = previousMonth.tickers.find(
        (t) => t.symbol === cleanSymbol
      );
      if (prevTicker) {
        streakMonths = prevTicker.streakMonths + 1;
        previousTickerId = prevTicker.id;
      }
    }

    // Insert the ticker
    const [newTicker] = await db
      .insert(researchTickers)
      .values({
        researchMonthId: activeMonth.id,
        symbol: cleanSymbol,
        streakMonths,
        previousTickerId,
      })
      .returning();

    // Create a pending write-up entry
    await db.insert(analystWriteUps).values({
      researchTickerId: newTicker.id,
      symbol: cleanSymbol,
      monthKey: activeMonth.monthKey,
      status: "pending",
    });

    return NextResponse.json({
      ticker: {
        id: newTicker.id,
        symbol: cleanSymbol,
        streakMonths,
        addedAt: newTicker.addedAt,
      },
    });
  } catch (error) {
    console.error("Add ticker error:", error);
    return NextResponse.json(
      { error: "Failed to add ticker" },
      { status: 500 }
    );
  }
}

// DELETE: Remove a ticker from the active month's roster
export async function DELETE(req: NextRequest) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const { tickerId } = await req.json();

    await db
      .delete(researchTickers)
      .where(eq(researchTickers.id, tickerId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete ticker error:", error);
    return NextResponse.json(
      { error: "Failed to remove ticker" },
      { status: 500 }
    );
  }
}
