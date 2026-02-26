export interface FidelityRawRow {
  "Account Number"?: string;
  "Account Name"?: string;
  Symbol?: string;
  Description?: string;
  Quantity?: string;
  "Last Price"?: string;
  "Last Price Change"?: string;
  "Current Value"?: string;
  "Today's Gain/Loss Dollar"?: string;
  "Today's Gain/Loss Percent"?: string;
  "Total Gain/Loss Dollar"?: string;
  "Total Gain/Loss Percent"?: string;
  "Percent Of Account"?: string;
  "Cost Basis"?: string;
  "Cost Basis Per Share"?: string;
  Type?: string;
}

export interface ParsedHolding {
  symbol: string;
  description: string | null;
  accountNumber: string | null;
  accountType: string | null;
  quantity: number;
  lastPrice: number | null;
  lastPriceChange: number | null;
  currentValue: number;
  todayGainLoss: number | null;
  todayGainPct: number | null;
  totalGainLoss: number | null;
  totalGainPct: number | null;
  costBasisTotal: number | null;
  avgCostBasis: number | null;
  assetType: string | null;
}

export interface FidelityParseResult {
  holdings: ParsedHolding[];
  cashBalance: number;
  totalValue: number;
  warnings: string[];
  rawRowCount: number;
}
