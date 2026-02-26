import Papa from "papaparse";
import { parseCurrency, parsePercent, parseQuantity } from "./normalizer";
import type { FidelityRawRow, ParsedHolding, FidelityParseResult } from "./types";

const HEADER_MARKER = "Account Number";
const SKIP_SYMBOLS = new Set(["Pending Activity", ""]);
const CASH_KEYWORDS = ["FCASH", "SPAXX", "FDRXX", "FZFXX", "CORE"];

function isCashRow(symbol: string, description: string | null): boolean {
  if (CASH_KEYWORDS.some((kw) => symbol.toUpperCase().includes(kw))) return true;
  if (description && description.toLowerCase().includes("cash")) return true;
  return false;
}

function isDisclaimerRow(row: FidelityRawRow): boolean {
  const firstVal = Object.values(row)[0] || "";
  if (typeof firstVal !== "string") return false;
  return (
    firstVal.includes("The data and information") ||
    firstVal.includes("Brokerage services") ||
    firstVal.length > 200
  );
}

export function parseFidelityCsv(csvText: string): FidelityParseResult {
  const warnings: string[] = [];

  // Strip BOM if present
  let cleaned = csvText;
  if (cleaned.charCodeAt(0) === 0xfeff) {
    cleaned = cleaned.slice(1);
  }

  // Find the header row (Fidelity CSVs sometimes have preamble rows)
  const lines = cleaned.split("\n");
  let headerIdx = 0;
  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    if (lines[i].includes(HEADER_MARKER)) {
      headerIdx = i;
      break;
    }
  }

  // Rejoin from header onward
  const csvFromHeader = lines.slice(headerIdx).join("\n");

  const parsed = Papa.parse<FidelityRawRow>(csvFromHeader, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false, // We handle type conversion ourselves
  });

  if (parsed.errors.length > 0) {
    parsed.errors.forEach((err) => {
      warnings.push(`CSV parse error row ${err.row}: ${err.message}`);
    });
  }

  const holdings: ParsedHolding[] = [];
  let cashBalance = 0;
  let currentAccount: string | null = null;
  let currentAccountType: string | null = null;

  for (const row of parsed.data) {
    // Skip disclaimer/footer rows
    if (isDisclaimerRow(row)) break;

    const symbol = (row.Symbol || "").trim();

    // Skip empty or pending rows
    if (!symbol || SKIP_SYMBOLS.has(symbol)) continue;

    // Track account context
    if (row["Account Number"]) {
      currentAccount = row["Account Number"].trim();
    }
    if (row["Account Name"]) {
      currentAccountType = row["Account Name"].trim();
    }

    const description = row.Description?.trim() || null;
    const quantity = parseQuantity(row.Quantity);
    const currentValue = parseCurrency(row["Current Value"]);

    // Handle cash positions
    if (isCashRow(symbol, description)) {
      cashBalance += currentValue ?? 0;
      continue;
    }

    // Skip rows with no quantity (likely sub-headers or totals)
    if (quantity === null || quantity === 0) {
      warnings.push(`Skipped row with no quantity: ${symbol}`);
      continue;
    }

    holdings.push({
      symbol,
      description,
      accountNumber: currentAccount,
      accountType: currentAccountType,
      quantity,
      lastPrice: parseCurrency(row["Last Price"]),
      lastPriceChange: parseCurrency(row["Last Price Change"]),
      currentValue: currentValue ?? 0,
      todayGainLoss: parseCurrency(row["Today's Gain/Loss Dollar"]),
      todayGainPct: parsePercent(row["Today's Gain/Loss Percent"]),
      totalGainLoss: parseCurrency(row["Total Gain/Loss Dollar"]),
      totalGainPct: parsePercent(row["Total Gain/Loss Percent"]),
      costBasisTotal: parseCurrency(row["Cost Basis"]),
      avgCostBasis: parseCurrency(row["Cost Basis Per Share"]),
      assetType: row.Type?.trim() || null,
    });
  }

  const totalValue =
    holdings.reduce((sum, h) => sum + h.currentValue, 0) + cashBalance;

  return {
    holdings,
    cashBalance,
    totalValue,
    warnings,
    rawRowCount: parsed.data.length,
  };
}
