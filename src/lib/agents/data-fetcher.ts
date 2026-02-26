import { getYahooQuoteData } from "@/lib/market-data/yahoo";

export interface QuantDataResult {
  ticker: string;
  companyName: string;
  marketCap?: number;
  sector?: string;
  industry?: string;
  price?: number;
  beta?: number;
  dcf?: number;
  peRatio?: number | null;
  pbRatio?: number | null;
  debtToEquity?: number | null;
  currentRatio?: number | null;
  roe?: number | null;
  dividendYield?: number | null;
  evToEbitda?: number | null;
  earningsSurprises: Array<{
    date: string;
    actual: number | null;
    estimated: number | null;
  }>;
  priceHistory: string;
  ratingScore?: number;
  ratingRecommendation?: string;
}

/**
 * Fetch quantitative data for a stock using Yahoo Finance (free, no API key).
 */
export async function fetchQuantData(ticker: string): Promise<QuantDataResult> {
  const yahoo = await getYahooQuoteData(ticker);

  const recommendationScores: Record<string, number> = {
    strong_buy: 5,
    buy: 4,
    hold: 3,
    underperform: 2,
    sell: 1,
  };

  return {
    ticker: yahoo.ticker,
    companyName: yahoo.companyName,
    marketCap: yahoo.marketCap,
    sector: yahoo.sector,
    industry: yahoo.industry,
    price: yahoo.price,
    beta: yahoo.beta,
    dcf: yahoo.analystTargetPrice,
    peRatio: yahoo.peRatio ?? null,
    pbRatio: yahoo.pbRatio ?? null,
    debtToEquity: yahoo.debtToEquity != null ? yahoo.debtToEquity / 100 : null,
    currentRatio: yahoo.currentRatio ?? null,
    roe: yahoo.returnOnEquity ?? null,
    dividendYield: yahoo.dividendYield ?? null,
    evToEbitda: yahoo.evToEbitda ?? null,
    earningsSurprises: yahoo.earningsSurprises,
    priceHistory: yahoo.priceHistory,
    ratingScore: yahoo.analystRecommendation
      ? recommendationScores[yahoo.analystRecommendation]
      : undefined,
    ratingRecommendation: yahoo.analystRecommendation,
  };
}
