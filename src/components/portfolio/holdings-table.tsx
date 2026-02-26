"use client";

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import { ArrowUpDown, TrendingUp, TrendingDown, BarChart3 } from "lucide-react";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";

interface HoldingRow {
  id: string;
  symbol: string;
  description: string | null;
  quantity: string;
  lastPrice: string | null;
  currentValue: string;
  totalGainLoss: string | null;
  totalGainPct: string | null;
  costBasisTotal: string | null;
  assetType: string | null;
}

const columns: ColumnDef<HoldingRow>[] = [
  {
    accessorKey: "symbol",
    header: ({ column }) => (
      <button
        className="flex items-center gap-1"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Symbol <ArrowUpDown className="h-3.5 w-3.5" />
      </button>
    ),
    cell: ({ row }) => <span className="font-mono font-bold">{row.getValue("symbol")}</span>,
  },
  {
    accessorKey: "description",
    header: "Name",
    cell: ({ row }) => (
      <span className="max-w-[200px] truncate text-sm text-muted-foreground">
        {row.getValue("description")}
      </span>
    ),
  },
  {
    accessorKey: "quantity",
    header: "Shares",
    cell: ({ row }) => (
      <span className="font-mono">{Number(row.getValue("quantity")).toFixed(2)}</span>
    ),
  },
  {
    accessorKey: "lastPrice",
    header: "Price",
    cell: ({ row }) => {
      const val = row.getValue("lastPrice") as string | null;
      return <span className="font-mono">{val ? formatCurrency(Number(val)) : "—"}</span>;
    },
  },
  {
    accessorKey: "currentValue",
    header: ({ column }) => (
      <button
        className="flex items-center gap-1"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Value <ArrowUpDown className="h-3.5 w-3.5" />
      </button>
    ),
    cell: ({ row }) => (
      <span className="font-mono font-semibold">
        {formatCurrency(Number(row.getValue("currentValue")))}
      </span>
    ),
    sortingFn: (a, b) =>
      Number(a.getValue("currentValue")) - Number(b.getValue("currentValue")),
  },
  {
    accessorKey: "costBasisTotal",
    header: "Cost Basis",
    cell: ({ row }) => {
      const val = row.getValue("costBasisTotal") as string | null;
      return <span className="font-mono">{val ? formatCurrency(Number(val)) : "—"}</span>;
    },
  },
  {
    accessorKey: "totalGainLoss",
    header: ({ column }) => (
      <button
        className="flex items-center gap-1"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Gain/Loss <ArrowUpDown className="h-3.5 w-3.5" />
      </button>
    ),
    cell: ({ row }) => {
      const gain = row.getValue("totalGainLoss") as string | null;
      const pct = row.original.totalGainPct;
      if (!gain) return <span className="text-muted-foreground">—</span>;

      const isPositive = Number(gain) >= 0;
      return (
        <div className={cn("flex items-center gap-1 font-mono", isPositive ? "text-gain" : "text-loss")}>
          {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          <span>{formatCurrency(Number(gain))}</span>
          {pct && <span className="text-xs">({formatPercent(Number(pct))})</span>}
        </div>
      );
    },
    sortingFn: (a, b) =>
      Number(a.getValue("totalGainLoss") ?? 0) - Number(b.getValue("totalGainLoss") ?? 0),
  },
];

interface HoldingsTableProps {
  data: HoldingRow[];
}

export function HoldingsTable({ data }: HoldingsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "currentValue", desc: true },
  ]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-hidden rounded-xl border border-border/60">
      <table className="w-full">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className="border-b bg-muted/30">
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="sticky top-0 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-20 text-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                    <BarChart3 className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-lg font-medium">No holdings yet</p>
                  <p className="text-sm text-muted-foreground">
                    Import a Fidelity CSV to see your portfolio here.
                  </p>
                </div>
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row, idx) => (
              <tr
                key={row.id}
                className={cn(
                  "border-b transition-colors hover:bg-muted/50",
                  idx % 2 === 1 && "bg-muted/10"
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3.5 text-sm">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
