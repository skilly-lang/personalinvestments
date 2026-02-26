import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { holdings, importBatches } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  if (!db) {
    return NextResponse.json({
      holdings: [],
      batch: null,
      totalValue: 0,
      cashBalance: 0,
    });
  }

  try {
    // Get the active import batch
    const activeBatch = await db.query.importBatches.findFirst({
      where: eq(importBatches.isActive, true),
      orderBy: [desc(importBatches.importedAt)],
    });

    if (!activeBatch) {
      return NextResponse.json({
        holdings: [],
        batch: null,
        totalValue: 0,
        cashBalance: 0,
      });
    }

    const holdingsList = await db.query.holdings.findMany({
      where: eq(holdings.importBatchId, activeBatch.id),
    });

    return NextResponse.json({
      holdings: holdingsList,
      batch: {
        id: activeBatch.id,
        fileName: activeBatch.fileName,
        importedAt: activeBatch.importedAt,
        totalValue: activeBatch.totalValue,
        cashBalance: activeBatch.cashBalance,
        holdingCount: activeBatch.holdingCount,
        warnings: activeBatch.parseWarnings,
      },
      totalValue: Number(activeBatch.totalValue),
      cashBalance: Number(activeBatch.cashBalance),
    });
  } catch (error) {
    console.error("Holdings fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch holdings" },
      { status: 500 }
    );
  }
}
