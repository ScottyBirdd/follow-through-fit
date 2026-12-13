import { createFileRoute, Link } from "@tanstack/react-router";

import { FatVisual } from "@/components/fit/fat-visual";
import { StatusPill } from "@/components/fit/status-pill";
import { calorieBalance, formatCal, formatSigned, weekdayLetter } from "@/lib/calories";
import { useFit } from "@/lib/fit-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_shell/body")({
  head: () => ({
    meta: [
      { title: "Fat gain and loss — Follow Through Fit" },
      { name: "description", content: "See whether your calories are burning fat or building it." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Fat gain and loss — Follow Through Fit" },
      {
        property: "og:description",
        content: "See whether your calories are burning fat or building it.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Body,
});

function Body() {
  const { state, balance, weeklyChange, todayTotal, needs, week, totals } = useFit();
  const last7 = totals.slice(-7);
  const maxAbs = Math.max(
    300,
    ...last7.map((d) => (d.consumed > 0 ? Math.abs(calorieBalance(d.net, needs)) : 0)),
  );
  const toneText =
    state === "deficit" ? "text-loss" : state === "surplus" ? "text-surplus" : "text-foreground";
  const trendTone =
    week.avgBalance < 0 ? "text-loss" : week.avgBalance > 0 ? "text-surplus" : "text-foreground";

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">Fat gain / loss</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="animate-fade-up rounded-3xl border border-border bg-card p-6 text-center">
          <StatusPill state={state} />
          <FatVisual state={state} balance={balance} className="mx-auto mt-2 h-72 w-auto" />
          {state === "empty" ? (
            <Link
              to="/log"
              className="mt-2 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
            >
              Log today's food
            </Link>
          ) : (
            <>
              <p className={cn("font-display text-4xl font-extrabold tabular-nums", toneText)}>
                {formatSigned(balance)} cal
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {balance < 0 ? "below" : balance > 0 ? "above" : "right at"} what your body uses
                today
              </p>
            </>
          )}
        </section>

        <div className="space-y-4">
          <section className="animate-fade-up rounded-3xl border border-border bg-card p-5">
            <h2 className="text-lg font-bold">Today's maths</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label="Calories consumed" value={formatCal(todayTotal.consumed)} />
              <Row
                label="Calories burned in workouts"
                value={`− ${formatCal(todayTotal.burned)}`}
              />
              <Row label="Net calories" value={formatCal(todayTotal.net)} strong />
              <Row label="Your body uses about" value={formatCal(needs)} />
            </dl>
            <div className="mt-4 rounded-2xl bg-secondary p-4">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Estimated weekly weight change
              </p>
              <p className={cn("mt-1 font-display text-3xl font-bold tabular-nums", toneText)}>
                {state === "empty" ? "—" : `${formatSigned(weeklyChange, 1)} lb`}
              </p>
              <p className="text-xs text-muted-foreground">if every day looked like today</p>
            </div>
          </section>

          <section className="animate-fade-up rounded-3xl border border-border bg-card p-5">
            <h2 className="text-lg font-bold">7-day fat trend</h2>
            {week.loggedDays === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Log food on a few days to see your trend.
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Over {week.loggedDays} logged {week.loggedDays === 1 ? "day" : "days"} you're
                trending{" "}
                <span className={cn("font-semibold", trendTone)}>
                  {formatSigned(week.weeklyChangeLb, 1)} lb per week
                </span>
                , about{" "}
                <span className={cn("font-semibold", trendTone)}>
                  {formatSigned(week.fatChangeLb, 1)} lb
                </span>{" "}
                of fat so far.
              </p>
            )}
            <div className="mt-4 grid grid-cols-7 gap-2" aria-hidden="true">
              {last7.map((d) => {
                const logged = d.consumed > 0;
                const b = calorieBalance(d.net, needs);
                const h = logged ? Math.max(8, Math.round((Math.abs(b) / maxAbs) * 100)) : 4;
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1.5">
                    <div className="flex h-24 w-full items-end justify-center rounded-lg bg-secondary p-1">
                      <div
                        className={cn(
                          "w-full rounded-md transition-[height] duration-700",
                          !logged && "bg-muted-foreground/30",
                          logged && b <= 0 && "bg-loss",
                          logged && b > 0 && "bg-surplus",
                        )}
                        style={{ height: `${h}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {weekdayLetter(d.date)}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-loss" /> Deficit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-surplus" /> Surplus
              </span>
            </p>
          </section>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        These are estimates based on your profile and roughly 3,500 calories per pound of fat. Real
        results vary from person to person.
      </p>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3",
        strong && "border-t border-border pt-2 font-semibold",
      )}
    >
      <dt className={cn("min-w-0", !strong && "text-muted-foreground")}>{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}
