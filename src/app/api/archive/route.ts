import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { researchMonths } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

// GET: List all archived months
export async function GET() {
  if (!db) {
    return NextResponse.json({ months: [] });
  }

  try {
    const archived = await db.query.researchMonths.findMany({
      where: eq(researchMonths.status, "archived"),
      orderBy: [desc(researchMonths.monthKey)],
      with: {
        tickers: {
          with: {
            writeUp: {
              columns: {
                id: true,
                status: true,
                tldr: true,
                symbol: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      months: archived.map((m) => ({
        id: m.id,
        monthKey: m.monthKey,
        archivedAt: m.archivedAt,
        tickerCount: m.tickers.length,
        tickers: m.tickers.map((t) => ({
          symbol: t.symbol,
          streakMonths: t.streakMonths,
          writeUpStatus: t.writeUp?.status ?? "none",
          tldr: t.writeUp?.tldr,
        })),
      })),
    });
  } catch (error) {
    console.error("Archive fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch archive" },
      { status: 500 }
    );
  }
}
