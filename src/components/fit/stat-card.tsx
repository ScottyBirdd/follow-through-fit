import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  unit,
  icon: Icon,
  tone = "default",
  footer,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: LucideIcon;
  tone?: "default" | "loss" | "surplus";
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("animate-fade-up rounded-2xl border border-border bg-card p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-xs leading-tight font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <Icon
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0",
            tone === "loss" && "text-loss",
            tone === "surplus" && "text-surplus",
            tone === "default" && "text-muted-foreground",
          )}
        />
      </div>
      <p className="mt-2 font-display text-3xl font-bold tabular-nums">
        <span className={cn(tone === "loss" && "text-loss", tone === "surplus" && "text-surplus")}>
          {value}
        </span>
        {unit && <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>}
      </p>
      {footer && <div className="mt-1 text-xs text-muted-foreground">{footer}</div>}
    </div>
  );
}
