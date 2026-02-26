import { generateText } from "ai";
import { analystModel } from "@/lib/ai/client";
import { buildAnalystPrompt } from "@/lib/ai/prompts";
import type { QuantDataResult } from "./data-fetcher";
import type { WebSearchResult } from "./web-searcher";
import type { SecFiling } from "./sec-fetcher";

export interface SynthesisResult {
  bullCase: string;
  bearCase: string;
  tldr: string;
  fullMarkdown: string;
  whatChanged?: string;
  tokensUsed: number;
  durationMs: number;
}

interface PriorThesis {
  monthKey: string;
  bullCase: string;
  bearCase: string;
  tldr: string;
}

export async function synthesizeAnalysis(
  quantData: QuantDataResult,
  webData: WebSearchResult,
  secFilings: SecFiling[],
  priorThesis?: PriorThesis
): Promise<SynthesisResult> {
  const startTime = Date.now();

  const prompt = buildAnalystPrompt(
    quantData,
    {
      results: webData.rawResults.map((r) => ({
        title: r.title,
        url: r.url,
        content: r.content,
      })),
    },
    { filings: secFilings },
    priorThesis
  );

  const { text, usage } = await generateText({
    model: analystModel,
    prompt,
    maxTokens: 4000,
  });

  const durationMs = Date.now() - startTime;

  // Parse the structured output
  const sections = parseAnalystOutput(text);

  return {
    bullCase: sections.bullCase,
    bearCase: sections.bearCase,
    tldr: sections.tldr,
    fullMarkdown: text,
    whatChanged: sections.whatChanged,
    tokensUsed: (usage?.totalTokens ?? 0),
    durationMs,
  };
}

function parseAnalystOutput(text: string): {
  tldr: string;
  bullCase: string;
  bearCase: string;
  whatChanged?: string;
  fullAnalysis: string;
} {
  const sectionRegex = /###\s*(.*)/g;
  const sections: Record<string, string> = {};

  let match;
  while ((match = sectionRegex.exec(text)) !== null) {
    const header = match[1].trim().toLowerCase();
    const content = text
      .slice(match.index + match[0].length)
      .split(/\n###/)[0]
      .trim();

    if (header.includes("tl;dr") || header.includes("tldr")) {
      sections.tldr = content;
    } else if (header.includes("bull")) {
      sections.bullCase = content;
    } else if (header.includes("bear")) {
      sections.bearCase = content;
    } else if (header.includes("what changed") || header.includes("changed")) {
      sections.whatChanged = content;
    } else if (header.includes("full analysis") || header.includes("analysis")) {
      sections.fullAnalysis = content;
    }
  }

  return {
    tldr: sections.tldr ?? "Analysis could not be parsed.",
    bullCase: sections.bullCase ?? "Analysis could not be parsed.",
    bearCase: sections.bearCase ?? "Analysis could not be parsed.",
    whatChanged: sections.whatChanged,
    fullAnalysis: sections.fullAnalysis ?? text,
  };
}
