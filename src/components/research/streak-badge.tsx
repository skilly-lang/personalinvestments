import { Badge } from "@/components/ui/badge";

interface StreakBadgeProps {
  months: number;
}

export function StreakBadge({ months }: StreakBadgeProps) {
  if (months < 2) return null;

  const variant =
    months >= 4
      ? "destructive"
      : months === 3
        ? "warning"
        : "secondary";

  return (
    <Badge variant={variant} className="text-[10px]">
      {months}-Month Hold
    </Badge>
  );
}
