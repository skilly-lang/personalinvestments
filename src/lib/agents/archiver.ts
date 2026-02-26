import { db } from "@/lib/db";
import { researchMonths, researchTickers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { currentMonthKey } from "@/lib/utils";

/**
 * Archive the current research month and create a new one.
 * Calculates streaks for any tickers that carry over.
 * Plain async function (no Inngest).
 */
export async function archiveMonth(): Promise<{
  status: string;
  archivedMonth?: string;
  newMonth?: string;
  message?: string;
}> {
  if (!db) throw new Error("Database not configured");
  const database = db;

  const newMonthKey = currentMonthKey();

  // Step 1: Find the currently active research month
  const activeMonth = await database.query.researchMonths.findFirst({
    where: eq(researchMonths.status, "active"),
    with: { tickers: true },
  });

  if (!activeMonth) {
    return { status: "no-active-month", message: "No active research month to archive." };
  }

  if (activeMonth.monthKey === newMonthKey) {
    return { status: "already-current", message: "Active month is already current." };
  }

  // Step 2: Archive the old month
  await database
    .update(researchMonths)
    .set({
      status: "archived",
      archivedAt: new Date(),
    })
    .where(eq(researchMonths.id, activeMonth.id));

  // Step 3: Create the new month
  const [newMonth] = await database
    .insert(researchMonths)
    .values({
      monthKey: newMonthKey,
      status: "active",
    })
    .returning();

  // Step 4: Calculate streaks
  const newTickers = await database.query.researchTickers.findMany({
    where: eq(researchTickers.researchMonthId, newMonth.id),
  });

  for (const newTicker of newTickers) {
    const oldTicker = activeMonth.tickers.find(
      (t) => t.symbol === newTicker.symbol
    );

    if (oldTicker) {
      await database
        .update(researchTickers)
        .set({
          streakMonths: oldTicker.streakMonths + 1,
          previousTickerId: oldTicker.id,
        })
        .where(eq(researchTickers.id, newTicker.id));
    }
  }

  return {
    status: "archived",
    archivedMonth: activeMonth.monthKey,
    newMonth: newMonthKey,
  };
}
