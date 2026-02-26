import { generateText } from "ai";
import { analystModel } from "@/lib/ai/client";
import { buildKnowledgeSynthesisPrompt } from "@/lib/ai/prompts";

export interface WebSearchResult {
  rawResults: Array<{ title: string; url: string; content: string }>;
  filteredSummary: string;
}

/**
 * Instead of web searching (Tavily), use Claude's training knowledge
 * to synthesize competitive landscape, recent news, and market context.
 */
export async function searchAndFilter(
  ticker: string,
  companyName: string
): Promise<WebSearchResult> {
  const prompt = buildKnowledgeSynthesisPrompt(ticker, companyName);

  const { text } = await generateText({
    model: analystModel,
    prompt,
    maxTokens: 2500,
  });

  return {
    rawResults: [
      {
        title: `Claude Knowledge Synthesis: ${ticker}`,
        url: "claude-knowledge",
        content: text,
      },
    ],
    filteredSummary: text,
  };
}
