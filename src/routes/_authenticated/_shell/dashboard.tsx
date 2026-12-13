import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Dumbbell, Flame, Scale, Target, Utensils, Zap } from "lucide-react";

import { FatVisual } from "@/components/fit/fat-visual";
import { StatCard } from "@/components/fit/stat-card";
import { StatusPill } from "@/components/fit/status-pill";
import { formatCal, formatSigned } from "@/lib/calories";
import { useFit } from "@/lib/fit-data";

export const Route = createFileRoute("/_authenticated/_shell/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Follow Through Fit" },
      { name: "description", content: "Today's calories, workouts and weight at a glance." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Dashboard — Follow Through Fit" },
      { property: "og:description", content: "Today's calories, workouts and weight at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const fit = useFit();
  const { todayTotal, state, balance, weeklyChange, currentWeight, goalWeight, needs } = fit;
  const firstName = fit.profile?.name.trim().split(/\s+/)[0] ?? "";
  const toGo = currentWeight != null && goalWeight != null ? currentWeight - goalWeight : null;
  const tone = state === "deficit" ? "loss" : state === "surplus" ? "surplus" : "default";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        <h1 className="text-3xl font-extrabold">Hi{firstName ? `, ${firstName}` : ""}</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Link
          to="/body"
          className="group animate-fade-up rounded-3xl border border-border bg-card p-5 transition-colors hover:border-primary/40 md:col-span-2"
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:block">
            <div className="min-w-0 md:text-center">
              <StatusPill state={state} />
              <p className="mt-3 font-display text-3xl font-bold tabular-nums">
                {state === "empty" ? "—" : `${formatSigned(weeklyChange, 1)} lb`}
              </p>
              <p className="text-sm text-muted-foreground">estimated per week at today's pace</p>
              <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                See details
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </p>
            </div>
            <FatVisual
              state={state}
              balance={balance}
              className="h-36 w-auto shrink-0 md:mx-auto md:mt-3 md:h-52"
            />
          </div>
        </Link>

        <div className="grid grid-cols-2 gap-4 md:col-span-3 md:grid-cols-3">
          <StatCard
            label="Calories Consumed Today"
            value={formatCal(todayTotal.consumed)}
            unit="cal"
            icon={Utensils}
          />
          <StatCard
            label="Calories Burned Today"
            value={formatCal(todayTotal.burned)}
            unit="cal"
            icon={Flame}
          />
          <StatCard
            label="Net Calories"
            value={formatCal(todayTotal.net)}
            unit="cal"
            icon={Zap}
            tone={tone}
            className="col-span-2 md:col-span-1"
            footer={<>Your body uses about {formatCal(needs)} a day</>}
          />
          <StatCard
            label="Current Weight"
            value={currentWeight == null ? "—" : String(currentWeight)}
            unit="lb"
            icon={Scale}
          />
          <StatCard
            label="Goal Weight"
            value={goalWeight == null ? "—" : String(goalWeight)}
            unit="lb"
            icon={Target}
            footer={
              toGo == null
                ? undefined
                : Math.abs(toGo) < 0.05
                  ? "Goal reached"
                  : `${Math.abs(toGo).toFixed(1)} lb to ${toGo > 0 ? "lose" : "gain"}`
            }
          />
          <div className="col-span-2 grid grid-cols-3 gap-2 md:col-span-1 md:grid-cols-1">
            <QuickLink tab="food" label="Add food" icon={Utensils} />
            <QuickLink tab="workouts" label="Add workout" icon={Dumbbell} />
            <QuickLink tab="weight" label="Add weight" icon={Scale} />
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickLink({
  tab,
  label,
  icon: Icon,
}: {
  tab: "food" | "workouts" | "weight";
  label: string;
  icon: typeof Utensils;
}) {
  return (
    <Link
      to="/log"
      search={{ tab }}
      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-secondary px-2 py-3 text-center text-xs font-semibold transition-colors hover:bg-accent md:flex-row md:justify-start md:px-4 md:text-sm"
    >
      <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
      {label}
    </Link>
  );
}
