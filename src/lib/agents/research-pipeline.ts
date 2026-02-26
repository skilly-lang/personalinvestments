import { db } from "@/lib/db";
import { analystWriteUps, researchTickers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { fetchQuantData } from "./data-fetcher";
import { searchAndFilter } from "./web-searcher";
import { fetchSecFilings } from "./sec-fetcher";
import { synthesizeAnalysis } from "./synthesizer";

interface TickerJob {
  tickerId: string;
  symbol: string;
  monthKey: string;
}

/**
 * Analyze a single ticker — fetches data, synthesizes, and writes results to DB.
 * Plain async function (no Inngest).
 */
export async function analyzeTickerAsync(job: TickerJob): Promise<void> {
  if (!db) throw new Error("Database not configured");
  const database = db;

  const { tickerId, symbol } = job;

  // Mark write-up as running
  await database
    .update(analystWriteUps)
    .set({ status: "running", errorMessage: null, updatedAt: new Date() })
    .where(eq(analystWriteUps.researchTickerId, tickerId));

  try {
    // Step 1: Fetch quantitative data from Yahoo Finance
    const quantData = await fetchQuantData(symbol);

    // Step 2: Claude knowledge synthesis (replaces web search)
    const webData = await searchAndFilter(symbol, quantData.companyName);

    // Step 3: Fetch SEC filings (free EDGAR API)
    const secFilings = await fetchSecFilings(symbol);

    // Step 4: Load streak context (prior month's thesis if applicable)
    let priorThesis: {
      monthKey: string;
      bullCase: string;
      bearCase: string;
      tldr: string;
    } | undefined;

    const ticker = await database.query.researchTickers.findFirst({
      where: eq(researchTickers.id, tickerId),
    });

    if (ticker && ticker.streakMonths >= 2 && ticker.previousTickerId) {
      const priorWriteUp = await database.query.analystWriteUps.findFirst({
        where: eq(analystWriteUps.researchTickerId, ticker.previousTickerId),
      });

      if (priorWriteUp?.bullCase) {
        priorThesis = {
          monthKey: priorWriteUp.monthKey,
          bullCase: priorWriteUp.bullCase,
          bearCase: priorWriteUp.bearCase ?? "",
          tldr: priorWriteUp.tldr ?? "",
        };
      }
    }

    // Step 5: Synthesize with Claude
    const synthesis = await synthesizeAnalysis(
      quantData,
      webData,
      secFilings,
      priorThesis
    );

    // Step 6: Write results to database
    await database
      .update(analystWriteUps)
      .set({
        status: "complete",
        bullCase: synthesis.bullCase,
        bearCase: synthesis.bearCase,
        tldr: synthesis.tldr,
        fullMarkdown: synthesis.fullMarkdown,
        quantDataSnapshot: quantData,
        webSearchResults: webData.rawResults,
        secFilingsUsed: secFilings,
        llmModelUsed: "claude-sonnet-4-5-20250514",
        llmTokensUsed: synthesis.tokensUsed,
        generationDurationMs: synthesis.durationMs,
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(analystWriteUps.researchTickerId, tickerId));
  } catch (error) {
    // Mark as failed with error message
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Analysis failed for ${symbol}:`, message);

    await database
      .update(analystWriteUps)
      .set({
        status: "failed",
        errorMessage: message,
        updatedAt: new Date(),
      })
      .where(eq(analystWriteUps.researchTickerId, tickerId));
  }
}

/**
 * Analyze multiple tickers, processing 2 at a time.
 */
export async function analyzeTickersBatch(jobs: TickerJob[]): Promise<void> {
  const concurrency = 2;

  for (let i = 0; i < jobs.length; i += concurrency) {
    const batch = jobs.slice(i, i + concurrency);
    await Promise.allSettled(batch.map((job) => analyzeTickerAsync(job)));
  }
}
