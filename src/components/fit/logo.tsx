import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-bold", className)}>
      <svg viewBox="0 0 64 64" className="size-7 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-secondary" />
        <path
          d="M16 40 28 28l8 8 12-14M40 20h10v10"
          fill="none"
          className="stroke-primary"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="truncate">Follow Through Fit</span>
    </span>
  );
}
