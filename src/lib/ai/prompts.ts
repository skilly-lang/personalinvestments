interface QuantData {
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
  earningsSurprises?: Array<{
    date: string;
    actual: number | null;
    estimated: number | null;
  }>;
  priceHistory?: string; // summary of 1Y price action
  ratingScore?: number;
  ratingRecommendation?: string;
}

interface WebSearchData {
  results: Array<{
    title: string;
    url: string;
    content: string;
  }>;
}

interface SecFilingData {
  filings: Array<{
    type: string;
    date: string;
    excerpt: string;
  }>;
}

interface PriorThesis {
  monthKey: string;
  bullCase: string;
  bearCase: string;
  tldr: string;
}

export function buildAnalystPrompt(
  quant: QuantData,
  web: WebSearchData,
  sec: SecFilingData,
  priorThesis?: PriorThesis
): string {
  let prompt = `You are a world-class equity research analyst. Produce a rigorous, objective analysis of ${quant.ticker} (${quant.companyName}).

## QUANTITATIVE DATA
- Market Cap: ${quant.marketCap ? `$${(quant.marketCap / 1e9).toFixed(1)}B` : "N/A"}
- Sector: ${quant.sector ?? "N/A"} | Industry: ${quant.industry ?? "N/A"}
- Current Price: ${quant.price ? `$${quant.price.toFixed(2)}` : "N/A"}
- Beta: ${quant.beta ?? "N/A"}
- DCF Fair Value: ${quant.dcf ? `$${quant.dcf.toFixed(2)}` : "N/A"}
- P/E Ratio: ${quant.peRatio ?? "N/A"}
- P/B Ratio: ${quant.pbRatio ?? "N/A"}
- Debt/Equity: ${quant.debtToEquity ?? "N/A"}
- Current Ratio: ${quant.currentRatio ?? "N/A"}
- ROE: ${quant.roe ? `${(quant.roe * 100).toFixed(1)}%` : "N/A"}
- Dividend Yield: ${quant.dividendYield ? `${(quant.dividendYield * 100).toFixed(2)}%` : "N/A"}
- EV/EBITDA: ${quant.evToEbitda ?? "N/A"}
- Analyst Rating: ${quant.ratingRecommendation ?? "N/A"} (Score: ${quant.ratingScore ?? "N/A"}/5)
`;

  if (quant.earningsSurprises && quant.earningsSurprises.length > 0) {
    prompt += "\n### Recent Earnings Surprises\n";
    for (const e of quant.earningsSurprises) {
      const surprise =
        e.actual !== null && e.estimated !== null
          ? `${(((e.actual - e.estimated) / Math.abs(e.estimated)) * 100).toFixed(1)}%`
          : "N/A";
      prompt += `- ${e.date}: Actual $${e.actual ?? "N/A"} vs Est $${e.estimated ?? "N/A"} (${surprise} surprise)\n`;
    }
  }

  if (quant.priceHistory) {
    prompt += `\n### 1-Year Price Action\n${quant.priceHistory}\n`;
  }

  if (web.results.length > 0) {
    prompt += "\n## WEB INTELLIGENCE\n";
    for (const r of web.results) {
      prompt += `\n### ${r.title}\nSource: ${r.url}\n${r.content}\n`;
    }
  }

  if (sec.filings.length > 0) {
    prompt += "\n## SEC FILINGS\n";
    for (const f of sec.filings) {
      prompt += `\n### ${f.type} (${f.date})\n${f.excerpt}\n`;
    }
  }

  if (priorThesis) {
    prompt += `\n## PRIOR MONTH'S THESIS (${priorThesis.monthKey})
### Previous Bull Case
${priorThesis.bullCase}

### Previous Bear Case
${priorThesis.bearCase}

### Previous TL;DR
${priorThesis.tldr}
`;
  }

  prompt += `
## YOUR TASK
Synthesize ALL the above data into a deeply researched analyst write-up. You must:

1. Filter out noise — focus only on material, investment-relevant information
2. Cross-reference quantitative data with qualitative web intelligence
3. Be specific with numbers, not vague

${priorThesis ? "4. Since this is a STREAK ticker (held from a prior month), explicitly address what has changed since last month's thesis. Has the bull case strengthened or weakened? Have any bear case risks materialized?\n" : ""}
## OUTPUT FORMAT (respond in exactly this structure):

### TL;DR
[2-3 sentence executive summary of the investment thesis]

### Bull Case
[3-5 numbered points supporting a bullish thesis. Each point must cite specific data.]

### Bear Case
[3-5 numbered points supporting a bearish thesis. Each point must cite specific data.]

${priorThesis ? "### What Changed\n[2-3 paragraphs comparing current data to prior month's thesis. Be specific about what improved, deteriorated, or remained the same.]\n" : ""}
### Full Analysis
[4-6 paragraphs of detailed analysis covering valuation, growth catalysts, competitive positioning, risks, and technical setup.]
`;

  return prompt;
}

export function buildKnowledgeSynthesisPrompt(ticker: string, companyName: string): string {
  return `You are a financial research analyst with deep knowledge of public markets. Provide a comprehensive intelligence briefing on ${ticker} (${companyName}).

## YOUR TASK
Using your training knowledge, provide material information about this company covering:

### Competitive Landscape
- Key competitors and market positioning
- Competitive moats or advantages
- Market share trends

### Growth Catalysts
- Upcoming product launches, expansions, or strategic initiatives
- Industry tailwinds or macro factors
- Management strategy and execution track record

### Risk Factors
- Regulatory threats or pending litigation
- Competitive pressures or disruption risks
- Balance sheet concerns or cash flow issues
- Key person dependencies

### Recent Developments
- Most recent earnings highlights
- Any major corporate actions (M&A, restructuring, leadership changes)
- Analyst sentiment shifts

### Industry Context
- Sector trends affecting this company
- Macro environment implications
- Supply chain or input cost dynamics

Be specific and factual. If you are uncertain about a data point, say so rather than guessing. Focus on information that is material to an investment decision.`;
}

export function buildStreakDeltaPrompt(
  priorThesis: PriorThesis,
  currentData: { quantSummary: string; webSummary: string }
): string {
  return `Compare the prior month's investment thesis with current data and identify what has changed.

## PRIOR THESIS (${priorThesis.monthKey})
Bull Case: ${priorThesis.bullCase}
Bear Case: ${priorThesis.bearCase}
TL;DR: ${priorThesis.tldr}

## CURRENT DATA
${currentData.quantSummary}
${currentData.webSummary}

Provide a concise "What Changed" analysis in 2-3 paragraphs.`;
}
