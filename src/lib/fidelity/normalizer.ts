/**
 * Normalize Fidelity CSV values to clean numbers.
 * Handles: "$1,234.56", "+$1,234.56", "-$1,234.56", "12.34%", "+12.34%", "--", "n/a", ""
 */

export function parseCurrency(value: string | undefined | null): number | null {
  if (!value || value === "--" || value === "n/a" || value.trim() === "") {
    return null;
  }
  // Remove $, commas, and whitespace
  const cleaned = value.replace(/[$,\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export function parsePercent(value: string | undefined | null): number | null {
  if (!value || value === "--" || value === "n/a" || value.trim() === "") {
    return null;
  }
  // Remove %, +, whitespace
  const cleaned = value.replace(/[%\s]/g, "");
  const num = parseFloat(cleaned);
  if (isNaN(num)) return null;
  // Convert from percentage to decimal (12.34% → 0.1234)
  return num / 100;
}

export function parseQuantity(value: string | undefined | null): number | null {
  if (!value || value === "--" || value === "n/a" || value.trim() === "") {
    return null;
  }
  const cleaned = value.replace(/[,\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}
