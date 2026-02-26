import {
  pgTable,
  uuid,
  timestamp,
  text,
  varchar,
  numeric,
  integer,
  boolean,
  jsonb,
  uniqueIndex,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── Enums ──────────────────────────────────────────────────────────────

export const researchMonthStatus = pgEnum("research_month_status", [
  "active",
  "archived",
]);

export const writeUpStatus = pgEnum("write_up_status", [
  "pending",
  "running",
  "complete",
  "failed",
]);

// ── Import Batches ─────────────────────────────────────────────────────

export const importBatches = pgTable("import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow().notNull(),
  fileName: text("file_name").notNull(),
  fileStoragePath: text("file_storage_path"),
  totalValue: numeric("total_value", { precision: 14, scale: 2 }).notNull(),
  cashBalance: numeric("cash_balance", { precision: 14, scale: 2 }).notNull(),
  holdingCount: integer("holding_count").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  rawRowCount: integer("raw_row_count").notNull(),
  parseWarnings: jsonb("parse_warnings").$type<string[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const importBatchesRelations = relations(importBatches, ({ many }) => ({
  holdings: many(holdings),
  portfolioSnapshots: many(portfolioSnapshots),
}));

// ── Holdings ───────────────────────────────────────────────────────────

export const holdings = pgTable(
  "holdings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    symbol: varchar("symbol", { length: 20 }).notNull(),
    description: text("description"),
    accountNumber: varchar("account_number", { length: 50 }),
    accountType: varchar("account_type", { length: 50 }),
    quantity: numeric("quantity", { precision: 14, scale: 4 }).notNull(),
    lastPrice: numeric("last_price", { precision: 14, scale: 4 }),
    lastPriceChange: numeric("last_price_change", { precision: 14, scale: 4 }),
    currentValue: numeric("current_value", { precision: 14, scale: 2 }).notNull(),
    todayGainLoss: numeric("today_gain_loss", { precision: 14, scale: 2 }),
    todayGainPct: numeric("today_gain_pct", { precision: 8, scale: 4 }),
    totalGainLoss: numeric("total_gain_loss", { precision: 14, scale: 2 }),
    totalGainPct: numeric("total_gain_pct", { precision: 8, scale: 4 }),
    costBasisTotal: numeric("cost_basis_total", { precision: 14, scale: 2 }),
    avgCostBasis: numeric("avg_cost_basis", { precision: 14, scale: 4 }),
    assetType: varchar("asset_type", { length: 50 }),
    importBatchId: uuid("import_batch_id")
      .notNull()
      .references(() => importBatches.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("holdings_symbol_idx").on(table.symbol),
    index("holdings_batch_idx").on(table.importBatchId),
  ]
);

export const holdingsRelations = relations(holdings, ({ one }) => ({
  importBatch: one(importBatches, {
    fields: [holdings.importBatchId],
    references: [importBatches.id],
  }),
}));

// ── Portfolio Snapshots ────────────────────────────────────────────────

export const portfolioSnapshots = pgTable(
  "portfolio_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    snapshotDate: timestamp("snapshot_date", { withTimezone: true }).notNull(),
    totalValue: numeric("total_value", { precision: 14, scale: 2 }).notNull(),
    cashBalance: numeric("cash_balance", { precision: 14, scale: 2 }).notNull(),
    importBatchId: uuid("import_batch_id")
      .notNull()
      .references(() => importBatches.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("snapshot_date_idx").on(table.snapshotDate)]
);

export const portfolioSnapshotsRelations = relations(portfolioSnapshots, ({ one }) => ({
  importBatch: one(importBatches, {
    fields: [portfolioSnapshots.importBatchId],
    references: [importBatches.id],
  }),
}));

// ── Research Months ────────────────────────────────────────────────────

export const researchMonths = pgTable(
  "research_months",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    monthKey: varchar("month_key", { length: 7 }).notNull(), // "2026-02"
    status: researchMonthStatus("status").default("active").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("month_key_idx").on(table.monthKey)]
);

export const researchMonthsRelations = relations(researchMonths, ({ many }) => ({
  tickers: many(researchTickers),
  allocationPlan: many(allocationPlans),
}));

// ── Research Tickers ───────────────────────────────────────────────────

export const researchTickers = pgTable(
  "research_tickers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    researchMonthId: uuid("research_month_id")
      .notNull()
      .references(() => researchMonths.id, { onDelete: "cascade" }),
    symbol: varchar("symbol", { length: 20 }).notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
    streakMonths: integer("streak_months").default(1).notNull(),
    previousTickerId: uuid("previous_ticker_id").references(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (): any => researchTickers.id,
      { onDelete: "set null" }
    ),
  },
  (table) => [
    uniqueIndex("ticker_month_idx").on(table.researchMonthId, table.symbol),
    index("ticker_symbol_idx").on(table.symbol),
  ]
);

export const researchTickersRelations = relations(researchTickers, ({ one }) => ({
  researchMonth: one(researchMonths, {
    fields: [researchTickers.researchMonthId],
    references: [researchMonths.id],
  }),
  writeUp: one(analystWriteUps),
  previousTicker: one(researchTickers, {
    fields: [researchTickers.previousTickerId],
    references: [researchTickers.id],
  }),
}));

// ── Analyst Write-Ups ──────────────────────────────────────────────────

export const analystWriteUps = pgTable(
  "analyst_write_ups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    researchTickerId: uuid("research_ticker_id")
      .notNull()
      .references(() => researchTickers.id, { onDelete: "cascade" }),
    symbol: varchar("symbol", { length: 20 }).notNull(),
    monthKey: varchar("month_key", { length: 7 }).notNull(),
    status: writeUpStatus("status").default("pending").notNull(),
    bullCase: text("bull_case"),
    bearCase: text("bear_case"),
    tldr: text("tldr"),
    fullMarkdown: text("full_markdown"),
    quantDataSnapshot: jsonb("quant_data_snapshot"),
    webSearchResults: jsonb("web_search_results"),
    secFilingsUsed: jsonb("sec_filings_used"),
    pipelineRunId: varchar("pipeline_run_id", { length: 100 }),
    llmModelUsed: varchar("llm_model_used", { length: 50 }),
    llmTokensUsed: integer("llm_tokens_used"),
    generationDurationMs: integer("generation_duration_ms"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("writeup_ticker_idx").on(table.researchTickerId),
    index("writeup_symbol_idx").on(table.symbol),
    index("writeup_month_idx").on(table.monthKey),
  ]
);

export const analystWriteUpsRelations = relations(analystWriteUps, ({ one }) => ({
  researchTicker: one(researchTickers, {
    fields: [analystWriteUps.researchTickerId],
    references: [researchTickers.id],
  }),
}));

// ── Allocation Plans ───────────────────────────────────────────────────

export const allocationPlans = pgTable(
  "allocation_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    researchMonthId: uuid("research_month_id")
      .notNull()
      .references(() => researchMonths.id, { onDelete: "cascade" }),
    monthKey: varchar("month_key", { length: 7 }).notNull(),
    totalInvestment: numeric("total_investment", { precision: 14, scale: 2 }).notNull(),
    etfPct: numeric("etf_pct", { precision: 5, scale: 2 }).notNull(),
    stocksPct: numeric("stocks_pct", { precision: 5, scale: 2 }).notNull(),
    stockAllocations: jsonb("stock_allocations")
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    etfDollarAmount: numeric("etf_dollar_amount", { precision: 14, scale: 2 }).notNull(),
    stocksDollarAmount: numeric("stocks_dollar_amount", {
      precision: 14,
      scale: 2,
    }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("allocation_month_idx").on(table.researchMonthId)]
);

export const allocationPlansRelations = relations(allocationPlans, ({ one }) => ({
  researchMonth: one(researchMonths, {
    fields: [allocationPlans.researchMonthId],
    references: [researchMonths.id],
  }),
}));
