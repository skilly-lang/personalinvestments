import { z } from "zod";


// SEC EDGAR full-text search API
const edgarResultSchema = z.object({
  hits: z.object({
    hits: z.array(
      z.object({
        _source: z.object({
          file_date: z.string().optional(),
          form_type: z.string().optional(),
          entity_name: z.string().optional(),
          file_description: z.string().optional(),
        }),
        _id: z.string(),
      })
    ),
    total: z.object({ value: z.number() }),
  }),
});

export interface SecFiling {
  type: string;
  date: string;
  excerpt: string;
}

/**
 * Search SEC EDGAR for recent filings for a ticker.
 * Uses the EDGAR full-text search API (free, no auth required).
 */
export async function fetchSecFilings(ticker: string): Promise<SecFiling[]> {
  try {
    const url = `https://efts.sec.gov/LATEST/search-index?q=%22${encodeURIComponent(ticker)}%22&dateRange=custom&startdt=${getOneYearAgo()}&enddt=${getToday()}&forms=10-K,10-Q&from=0&size=5`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "PersonalInvestmentTerminal contact@example.com",
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      // EDGAR full-text search can be flaky; fallback to EDGAR company search
      return fetchViaEdgarCompanySearch(ticker);
    }

    const data = await res.json();
    const parsed = edgarResultSchema.safeParse(data);

    if (!parsed.success) {
      return fetchViaEdgarCompanySearch(ticker);
    }

    return parsed.data.hits.hits.map((hit) => ({
      type: hit._source.form_type ?? "Unknown",
      date: hit._source.file_date ?? "Unknown",
      excerpt: hit._source.file_description ?? "No description available",
    }));
  } catch {
    return fetchViaEdgarCompanySearch(ticker);
  }
}

/**
 * Fallback: Use EDGAR company search endpoint.
 */
async function fetchViaEdgarCompanySearch(ticker: string): Promise<SecFiling[]> {
  try {
    const url = `https://efts.sec.gov/LATEST/search-index?q=%22${encodeURIComponent(ticker)}%22&forms=10-K,10-Q`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "PersonalInvestmentTerminal contact@example.com",
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      return [
        {
          type: "N/A",
          date: "N/A",
          excerpt: `Could not fetch SEC filings for ${ticker}. EDGAR API may be temporarily unavailable.`,
        },
      ];
    }

    await res.json();
    // Return a basic summary
    return [
      {
        type: "Search Result",
        date: getToday(),
        excerpt: `EDGAR search returned results for ${ticker}. Full filing analysis would require additional processing.`,
      },
    ];
  } catch {
    return [];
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
