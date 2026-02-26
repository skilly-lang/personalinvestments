import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { allocationPlans, researchMonths } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// GET: Fetch current allocation plan
export async function GET() {
  if (!db) {
    return NextResponse.json({ plan: null });
  }

  try {
    const activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
    });

    if (!activeMonth) {
      return NextResponse.json({ plan: null });
    }

    const plan = await db.query.allocationPlans.findFirst({
      where: eq(allocationPlans.researchMonthId, activeMonth.id),
    });

    return NextResponse.json({
      plan,
      month: { id: activeMonth.id, monthKey: activeMonth.monthKey },
    });
  } catch (error) {
    console.error("Fetch allocation error:", error);
    return NextResponse.json(
      { error: "Failed to fetch allocation plan" },
      { status: 500 }
    );
  }
}

// POST: Save or update allocation plan
export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = await req.json();
    const {
      totalInvestment,
      etfPct,
      stocksPct,
      stockAllocations,
    } = body;

    // Validate total percentages
    const totalStockPct = Object.values(stockAllocations as Record<string, number>).reduce(
      (sum: number, pct) => sum + (pct as number),
      0
    );

    if (Math.abs(totalStockPct - 100) > 0.5) {
      return NextResponse.json(
        { error: "Stock allocations must sum to 100%" },
        { status: 400 }
      );
    }

    if (Math.abs(etfPct + stocksPct - 100) > 0.5) {
      return NextResponse.json(
        { error: "ETF + Stocks percentages must sum to 100%" },
        { status: 400 }
      );
    }

    const activeMonth = await db.query.researchMonths.findFirst({
      where: eq(researchMonths.status, "active"),
    });

    if (!activeMonth) {
      return NextResponse.json({ error: "No active research month" }, { status: 404 });
    }

    const etfDollarAmount = (totalInvestment * etfPct) / 100;
    const stocksDollarAmount = (totalInvestment * stocksPct) / 100;

    // Upsert allocation plan
    const existing = await db.query.allocationPlans.findFirst({
      where: eq(allocationPlans.researchMonthId, activeMonth.id),
    });

    if (existing) {
      const [updated] = await db
        .update(allocationPlans)
        .set({
          totalInvestment: totalInvestment.toFixed(2),
          etfPct: etfPct.toFixed(2),
          stocksPct: stocksPct.toFixed(2),
          stockAllocations,
          etfDollarAmount: etfDollarAmount.toFixed(2),
          stocksDollarAmount: stocksDollarAmount.toFixed(2),
          updatedAt: new Date(),
        })
        .where(eq(allocationPlans.id, existing.id))
        .returning();

      return NextResponse.json({ plan: updated });
    }

    const [created] = await db
      .insert(allocationPlans)
      .values({
        researchMonthId: activeMonth.id,
        monthKey: activeMonth.monthKey,
        totalInvestment: totalInvestment.toFixed(2),
        etfPct: etfPct.toFixed(2),
        stocksPct: stocksPct.toFixed(2),
        stockAllocations,
        etfDollarAmount: etfDollarAmount.toFixed(2),
        stocksDollarAmount: stocksDollarAmount.toFixed(2),
      })
      .returning();

    return NextResponse.json({ plan: created });
  } catch (error) {
    console.error("Save allocation error:", error);
    return NextResponse.json(
      { error: "Failed to save allocation plan" },
      { status: 500 }
    );
  }
}
