import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCal, lastDays, shortDay } from "@/lib/calories";
import { useFit } from "@/lib/fit-data";
import { cn } from "@/lib/utils";

const RANGES = [7, 14, 30] as const;

export const Route = createFileRoute("/_authenticated/_shell/progress")({
  validateSearch: (s: Record<string, unknown>): { days?: number } => {
    const d = Number(s["days"]);
    return d === 14 || d === 30 ? { days: d } : {};
  },
  head: () => ({
    meta: [
      { title: "Progress — Follow Through Fit" },
      {
        name: "description",
        content: "Graphs of your weight, calories consumed, calories burned and net calories.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Progress — Follow Through Fit" },
      {
        property: "og:description",
        content: "Graphs of your weight, calories consumed, calories burned and net calories.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Progress,
});

const axis = { fontSize: 11, fill: "var(--muted-foreground)" };
const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  fontSize: 12,
  color: "var(--popover-foreground)",
};

function Progress() {
  const { days = 7 } = Route.useSearch();
  const { totals, weights, needs, today, goalWeight } = useFit();
  const data = totals.slice(-days).map((t) => ({ ...t, label: shortDay(t.date) }));
  const first = lastDays(days, today)[0] ?? today;
  const weightData = weights
    .filter((w) => w.entry_date >= first)
    .map((w) => ({ label: shortDay(w.entry_date), weight: w.weight_lb }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Progress</h1>
        <div className="flex rounded-full bg-secondary p-1" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <Link
              key={r}
              to="/progress"
              search={r === 7 ? {} : { days: r }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                r === days ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {r} days
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Weight trend" unit="lb">
          {weightData.length === 0 ? (
            <Empty text="Log your weight to start this graph." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={axis}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={axis}
                  tickLine={false}
                  axisLine={false}
                  domain={["dataMin - 3", "dataMax + 3"]}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [`${String(v)} lb`, "Weight"]}
                />
                {goalWeight != null && (
                  <ReferenceLine
                    y={goalWeight}
                    stroke="var(--loss)"
                    strokeDasharray="4 4"
                    ifOverflow="extendDomain"
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--chart-3)"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Calories consumed" unit="cal">
          <Bars data={data} dataKey="consumed" name="Consumed" fill="var(--chart-3)" />
        </ChartCard>

        <ChartCard title="Calories burned" unit="cal">
          <Bars data={data} dataKey="burned" name="Burned" fill="var(--chart-4)" />
        </ChartCard>

        <ChartCard
          title="Net calories"
          unit="cal"
          note={`Dashed line: your body uses about ${formatCal(needs)} a day`}
        >
          <Bars data={data} dataKey="net" name="Net" needs={needs} />
        </ChartCard>
      </div>
    </div>
  );
}

type Day = { label: string; consumed: number; burned: number; net: number };

function Bars({
  data,
  dataKey,
  name,
  fill,
  needs,
}: {
  data: Day[];
  dataKey: "consumed" | "burned" | "net";
  name: string;
  fill?: string;
  needs?: number;
}) {
  if (data.every((d) => d[dataKey] === 0))
    return <Empty text="Nothing logged in this period yet." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tick={axis} tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ fill: "var(--accent)" }}
          contentStyle={tooltipStyle}
          formatter={(v) => [`${formatCal(Number(v))} cal`, name]}
        />
        {needs != null && (
          <ReferenceLine
            y={needs}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            ifOverflow="extendDomain"
          />
        )}
        <Bar dataKey={dataKey} radius={[6, 6, 0, 0]} fill={fill ?? "var(--loss)"}>
          {needs != null &&
            data.map((d) => (
              <Cell
                key={d.label}
                fill={
                  d.consumed === 0
                    ? "var(--muted)"
                    : d.net > needs
                      ? "var(--surplus)"
                      : "var(--loss)"
                }
              />
            ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function ChartCard({
  title,
  unit,
  note,
  children,
}: {
  title: string;
  unit: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="animate-fade-up rounded-3xl border border-border bg-card p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="min-w-0 truncate text-lg font-bold">{title}</h2>
        <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
      </div>
      <div className="mt-3 h-52">{children}</div>
      {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl bg-secondary px-4 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
