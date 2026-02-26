import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { importBatches, holdings, portfolioSnapshots } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { parseFidelityCsv } from "@/lib/fidelity/parser";

export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const csvText = await file.text();
    const result = parseFidelityCsv(csvText);

    if (result.holdings.length === 0) {
      return NextResponse.json(
        { error: "No valid holdings found in CSV", warnings: result.warnings },
        { status: 400 }
      );
    }

    // Deactivate any currently active batch
    await db
      .update(importBatches)
      .set({ isActive: false })
      .where(eq(importBatches.isActive, true));

    // Create new import batch
    const [batch] = await db
      .insert(importBatches)
      .values({
        fileName: file.name,
        totalValue: result.totalValue.toFixed(2),
        cashBalance: result.cashBalance.toFixed(2),
        holdingCount: result.holdings.length,
        isActive: true,
        rawRowCount: result.rawRowCount,
        parseWarnings: result.warnings,
      })
      .returning();

    // Insert all holdings
    await db.insert(holdings).values(
      result.holdings.map((h) => ({
        symbol: h.symbol,
        description: h.description,
        accountNumber: h.accountNumber,
        accountType: h.accountType,
        quantity: h.quantity.toFixed(4),
        lastPrice: h.lastPrice?.toFixed(4) ?? null,
        lastPriceChange: h.lastPriceChange?.toFixed(4) ?? null,
        currentValue: h.currentValue.toFixed(2),
        todayGainLoss: h.todayGainLoss?.toFixed(2) ?? null,
        todayGainPct: h.todayGainPct?.toFixed(4) ?? null,
        totalGainLoss: h.totalGainLoss?.toFixed(2) ?? null,
        totalGainPct: h.totalGainPct?.toFixed(4) ?? null,
        costBasisTotal: h.costBasisTotal?.toFixed(2) ?? null,
        avgCostBasis: h.avgCostBasis?.toFixed(4) ?? null,
        assetType: h.assetType,
        importBatchId: batch.id,
      }))
    );

    // Create portfolio snapshot
    await db.insert(portfolioSnapshots).values({
      snapshotDate: new Date(),
      totalValue: result.totalValue.toFixed(2),
      cashBalance: result.cashBalance.toFixed(2),
      importBatchId: batch.id,
    });

    return NextResponse.json({
      batchId: batch.id,
      holdingsCount: result.holdings.length,
      totalValue: result.totalValue,
      cashBalance: result.cashBalance,
      warnings: result.warnings,
    });
  } catch (error) {
    console.error("Portfolio import error:", error);
    return NextResponse.json(
      { error: "Failed to import portfolio" },
      { status: 500 }
    );
  }
}
