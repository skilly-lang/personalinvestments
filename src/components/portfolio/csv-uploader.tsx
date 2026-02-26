"use client";

import { useCallback, useState } from "react";
import { useImportPortfolio } from "@/hooks/usePortfolio";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

export function CsvUploader() {
  const [dragActive, setDragActive] = useState(false);
  const importMutation = useImportPortfolio();

  const handleFile = useCallback(
    (file: File) => {
      if (!file.name.endsWith(".csv")) {
        return;
      }
      importMutation.mutate(file);
    },
    [importMutation]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Import Fidelity CSV
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`rounded-xl border-2 border-dashed p-12 text-center transition-all duration-200 ${
            dragActive
              ? "border-ring bg-ring/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {importMutation.isPending ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ring/10">
                <Loader2 className="h-7 w-7 animate-spin text-ring" />
              </div>
              <p className="text-sm text-muted-foreground">Parsing portfolio...</p>
            </div>
          ) : importMutation.isSuccess ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/10">
                <CheckCircle className="h-7 w-7 text-success" />
              </div>
              <p className="text-sm font-medium">
                Imported {importMutation.data.holdingsCount} holdings
              </p>
              <p className="text-xs text-muted-foreground">
                Total value: ${importMutation.data.totalValue.toLocaleString()}
              </p>
              {importMutation.data.warnings?.length > 0 && (
                <p className="text-xs text-warning">
                  {importMutation.data.warnings.length} warning(s)
                </p>
              )}
            </div>
          ) : importMutation.isError ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
                <AlertCircle className="h-7 w-7 text-destructive" />
              </div>
              <p className="text-sm text-destructive">{importMutation.error.message}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Upload className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Drag &amp; drop your Fidelity CSV here, or click to browse
              </p>
            </div>
          )}

          <input
            type="file"
            accept=".csv"
            onChange={handleInputChange}
            className="absolute inset-0 cursor-pointer opacity-0"
            style={{ position: "relative" }}
          />

          {!importMutation.isPending && (
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <label className="cursor-pointer">
                Choose File
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleInputChange}
                  className="hidden"
                />
              </label>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
