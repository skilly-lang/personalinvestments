import Link from "next/link";
import {
  BarChart3,
  Brain,
  PieChart,
  Archive,
  TrendingUp,
  ArrowRight,
} from "lucide-react";

const features = [
  {
    href: "/portfolio",
    icon: BarChart3,
    title: "Portfolio",
    description:
      "Track your Fidelity holdings, monitor P&L, and view real-time portfolio snapshots.",
    color: "text-chart-2",
    bg: "bg-chart-2/10",
  },
  {
    href: "/research",
    icon: Brain,
    title: "Research Desk",
    description:
      "AI-powered equity analysis with multi-step agentic research pipelines.",
    color: "text-ring",
    bg: "bg-ring/10",
  },
  {
    href: "/allocation",
    icon: PieChart,
    title: "Allocation Engine",
    description:
      "Dynamic capital allocation with configurable ETF/stock splits and position sizing.",
    color: "text-warning",
    bg: "bg-warning/10",
  },
  {
    href: "/archive",
    icon: Archive,
    title: "Archive",
    description:
      "Historical research months with streak tracking and previous write-ups.",
    color: "text-chart-4",
    bg: "bg-chart-4/10",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-10 p-8">
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ring/15 shadow-lg shadow-ring/10">
          <TrendingUp className="h-8 w-8 text-ring" />
        </div>
        <h1 className="text-5xl font-bold tracking-tight">
          Investment Terminal
        </h1>
        <p className="max-w-md text-center text-lg text-muted-foreground">
          AI-powered equity research & portfolio management.
          <br />
          Built for disciplined, data-driven investors.
        </p>
      </div>

      <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <Link
            key={feature.href}
            href={feature.href}
            className="group relative rounded-xl border border-border/60 bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-ring/30 hover:shadow-lg hover:shadow-ring/5"
          >
            <div className="flex items-start justify-between">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${feature.bg}`}
              >
                <feature.icon className={`h-5 w-5 ${feature.color}`} />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">{feature.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {feature.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
