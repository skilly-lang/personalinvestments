import { generateObject } from "ai";
import { analystModel } from "@/lib/ai/client";
import { validateTicker } from "@/lib/market-data/yahoo";
import { z } from "zod";

const discoverySchema = z.object({
  stocks: z.array(
    z.object({
      symbol: z.string().describe("NYSE/NASDAQ ticker symbol, uppercase"),
      companyName: z.string().describe("Full company name"),
      sector: z.string().describe("GICS sector"),
      rationale: z.string().describe("1-2 sentence reason for including this stock"),
    })
  ),
  themesSummary: z
    .string()
    .describe("2-3 sentence summary of the investment themes this month"),
});

export type DiscoveryResult = z.infer<typeof discoverySchema>;

/**
 * Use Claude to autonomously discover ~8 stocks worth researching.
 * Diversifies across sectors, mixing value/growth/dividend/contrarian styles.
 */
export async function discoverStocks(existingSymbols: string[] = []): Promise<DiscoveryResult> {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const excludeNote =
    existingSymbols.length > 0
      ? `\n\nDo NOT include these tickers (already being tracked): ${existingSymbols.join(", ")}`
      : "";

  const { object } = await generateObject({
    model: analystModel,
    schema: discoverySchema,
    prompt: `You are an autonomous equity research AI. Today is ${today}.

Your job: Select 8 stocks that are worth researching RIGHT NOW for a personal investor.

## SELECTION CRITERIA
- Pick stocks from at least 4 different sectors (Technology, Healthcare, Financials, Consumer, Energy, Industrials, etc.)
- Mix investment styles: include at least 2 growth stocks, 2 value stocks, 1 dividend stock, and 1 contrarian/turnaround play
- Include a mix of market caps: at least 2 large-cap ($50B+), 2 mid-cap ($10B-$50B), and 2 small/mid-cap ($2B-$10B)
- Favor stocks with upcoming catalysts (earnings, product launches, regulatory decisions, macro tailwinds)
- Include at least 1 stock that has recently pulled back >10% from highs (potential value opportunity)
- All tickers must be listed on NYSE or NASDAQ

## WHAT MAKES A GOOD PICK
- Stocks at inflection points (business model shifts, new management, industry disruption)
- Companies with strong competitive moats under temporary pressure
- High-quality businesses trading below fair value
- Secular growth stories with reasonable valuations
- Avoid meme stocks, penny stocks, and stocks with <$2B market cap${excludeNote}

Return exactly 8 stocks. Be specific about why each stock is interesting RIGHT NOW.`,
  });

  // Validate each ticker exists on Yahoo Finance
  const validated: DiscoveryResult["stocks"] = [];
  for (const stock of object.stocks) {
    const exists = await validateTicker(stock.symbol);
    if (exists) {
      validated.push(stock);
    }
  }

  return {
    stocks: validated,
    themesSummary: object.themesSummary,
  };
}
