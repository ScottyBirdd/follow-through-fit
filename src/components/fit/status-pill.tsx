import { Flame, TrendingUp, Minus, PencilLine } from "lucide-react";

import { statusText, type FatState } from "@/lib/calories";
import { cn } from "@/lib/utils";

const STYLE: Record<FatState, string> = {
  deficit: "bg-loss/15 text-loss",
  surplus: "bg-surplus/15 text-surplus",
  even: "bg-muted text-muted-foreground",
  empty: "bg-muted text-muted-foreground",
};

const ICON = { deficit: Flame, surplus: TrendingUp, even: Minus, empty: PencilLine };

export function StatusPill({ state, className }: { state: FatState; className?: string }) {
  const Icon = ICON[state];
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold",
        STYLE[state],
        className,
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{statusText(state)}</span>
    </span>
  );
}
