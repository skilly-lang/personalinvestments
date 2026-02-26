"use client";

import { CsvUploader } from "@/components/portfolio/csv-uploader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function ImportPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Import Portfolio</h1>

      <CsvUploader />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> How to Export from Fidelity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <ol className="list-decimal list-inside space-y-2">
            <li>Log in to Fidelity.com</li>
            <li>Navigate to Accounts &amp; Trade &rarr; Account Positions</li>
            <li>Click the Download icon (or &quot;Export&quot; button)</li>
            <li>Select CSV format</li>
            <li>Save the file and upload it here</li>
          </ol>
          <p className="text-xs">
            The CSV should include columns: Account Number, Symbol, Description,
            Quantity, Last Price, Current Value, Cost Basis, and Gain/Loss fields.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
