"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Brain,
  PieChart,
  Archive,
  Upload,
  TrendingUp,
} from "lucide-react";

const workspaceItems = [
  { href: "/portfolio", label: "Portfolio", icon: BarChart3 },
  { href: "/research", label: "Research Desk", icon: Brain },
  { href: "/allocation", label: "Allocation", icon: PieChart },
];

const toolItems = [
  { href: "/import", label: "Import CSV", icon: Upload },
  { href: "/archive", label: "Archive", icon: Archive },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-64 flex-col bg-gradient-to-b from-card to-background border-r border-border/60">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-border/60 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ring/15">
          <TrendingUp className="h-5 w-5 text-ring" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight">Terminal</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Investments
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 px-3 py-5">
        {/* Workspace Section */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
            Workspace
          </p>
          {workspaceItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-ring" />
                )}
                <item.icon
                  className={cn(
                    "h-5 w-5 transition-colors",
                    isActive ? "text-ring" : ""
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Tools Section */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
            Tools
          </p>
          {toolItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-ring" />
                )}
                <item.icon
                  className={cn(
                    "h-5 w-5 transition-colors",
                    isActive ? "text-ring" : ""
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-border/60 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <p className="text-xs text-muted-foreground">System Online</p>
        </div>
      </div>
    </aside>
  );
}
