"use client";

import { use } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ArchivedMonthPage({
  params,
}: {
  params: Promise<{ monthKey: string }>;
}) {
  const { monthKey } = use(params);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/archive">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to Archive
        </Link>
      </Button>

      <h1 className="text-2xl font-bold">Archive: {monthKey}</h1>
      <p className="text-muted-foreground">
        Detailed view of archived month coming soon.
      </p>
    </div>
  );
}
