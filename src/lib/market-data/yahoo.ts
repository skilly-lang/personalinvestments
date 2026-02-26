import yahooFinance from "yahoo-finance2";

export interface YahooQuoteData {
  ticker: string;
  companyName: string;
  sector?: string;
  industry?: string;
  marketCap?: number;
  price?: number;
  beta?: number;
  peRatio?: number;
  pbRatio?: number;
  dividendYield?: number;
  earningsPerShare?: number;
  revenueGrowth?: number;
  profitMargin?: number;
  debtToEquity?: number;
  currentRatio?: number;
  returnOnEquity?: number;
  evToEbitda?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  fiftyDayAverage?: number;
  twoHundredDayAverage?: number;
  shortPercentOfFloat?: number;
  analystTargetPrice?: number;
  analystRecommendation?: string;
  earningsSurprises: Array<{
    date: string;
    actual: number | null;
    estimated: number | null;
  }>;
  priceHistory: string;
}

/**
 * Fetch comprehensive quote data from Yahoo Finance (free, no API key).
 */
export async function getYahooQuoteData(ticker: string): Promise<YahooQuoteData> {
  const opts = { validateResult: false };

  // Use quote() for price/market data, quoteSummary() for detailed fundamentals
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const yf = yahooFinance as any;

  const [quoteResult, summaryResult, chartResult] = await Promise.allSettled([
    yf.quote(ticker, {}, opts),
    yf.quoteSummary(ticker, {
      modules: [
        "summaryProfile",
        "summaryDetail",
        "defaultKeyStatistics",
        "financialData",
      ],
    }, opts),
    yf.chart(ticker, {
      period1: getOneYearAgo(),
      period2: getToday(),
      interval: "1wk",
    }, opts),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const quote = quoteResult.status === "fulfilled" ? quoteResult.value as any : null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const summary = summaryResult.status === "fulfilled" ? summaryResult.value as any : null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chart = chartResult.status === "fulfilled" ? chartResult.value as any : null;

  const profile = summary?.summaryProfile;
  const detail = summary?.summaryDetail;
  const keyStats = summary?.defaultKeyStatistics;
  const financials = summary?.financialData;

  // Build price history summary
  let priceHistory = "No price data available.";
  if (chart?.quotes && chart.quotes.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bars = chart.quotes.filter((b: any) => b.close != null);
    if (bars.length > 0) {
      const firstBar = bars[0];
      const lastBar = bars[bars.length - 1];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const highs = bars.map((b: any) => b.high ?? 0);
      const lows = bars
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((b: any) => b.low != null)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((b: any) => b.low);
      const highPrice = Math.max(...highs);
      const lowPrice = lows.length > 0 ? Math.min(...lows) : 0;
      const openPrice = firstBar.open ?? firstBar.close ?? 0;
      const closePrice = lastBar.close ?? 0;
      const change =
        openPrice > 0
          ? (((closePrice - openPrice) / openPrice) * 100).toFixed(1)
          : "N/A";

      priceHistory =
        `1Y Range: $${lowPrice.toFixed(2)} – $${highPrice.toFixed(2)}. ` +
        `Opened at $${openPrice.toFixed(2)}, now $${closePrice.toFixed(2)} (${change}% change). ` +
        `${bars.length} weekly bars.`;
    }
  }

  return {
    ticker,
    companyName: quote?.shortName ?? quote?.longName ?? ticker,
    sector: profile?.sector,
    industry: profile?.industry,
    marketCap: quote?.marketCap,
    price: quote?.regularMarketPrice,
    beta: keyStats?.beta,
    peRatio: detail?.trailingPE,
    pbRatio: detail?.priceToBook,
    dividendYield: detail?.dividendYield,
    earningsPerShare: financials?.earningsGrowth,
    revenueGrowth: financials?.revenueGrowth,
    profitMargin: financials?.profitMargins,
    debtToEquity: financials?.debtToEquity,
    currentRatio: financials?.currentRatio,
    returnOnEquity: financials?.returnOnEquity,
    evToEbitda: keyStats?.enterpriseToEbitda,
    fiftyTwoWeekHigh: quote?.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: quote?.fiftyTwoWeekLow,
    fiftyDayAverage: quote?.fiftyDayAverage,
    twoHundredDayAverage: quote?.twoHundredDayAverage,
    shortPercentOfFloat: keyStats?.shortPercentOfFloat,
    analystTargetPrice: financials?.targetMeanPrice,
    analystRecommendation: financials?.recommendationKey,
    earningsSurprises: [],
    priceHistory,
  };
}

/**
 * Quick validation: check if a ticker symbol exists on Yahoo Finance.
 */
export async function validateTicker(ticker: string): Promise<boolean> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const yf = yahooFinance as any;
    const result = await yf.quote(ticker, {}, { validateResult: false });
    return !!result?.regularMarketPrice;
  } catch {
    return false;
  }
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getOneYearAgo(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().split("T")[0];
}
