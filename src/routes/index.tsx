import { createFileRoute, Link } from "@tanstack/react-router";
import { Dumbbell, LineChart, Scale, Utensils } from "lucide-react";
import { useState } from "react";

import { FatVisual } from "@/components/fit/fat-visual";
import { Logo } from "@/components/fit/logo";
import { StatusPill } from "@/components/fit/status-pill";
import { Slider } from "@/components/ui/slider";
import { useSignedInRedirect } from "@/hooks/use-signed-in-redirect";
import { fatState, formatCal, formatSigned, weeklyChangeLb } from "@/lib/calories";

const DESCRIPTION =
  "Log what you eat, your workouts and your weight, and watch a simple body visual show whether today is building fat or burning it.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Follow Through Fit — See your calories as fat loss or gain" },
      { name: "description", content: DESCRIPTION },
      {
        property: "og:title",
        content: "Follow Through Fit — See your calories as fat loss or gain",
      },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const DEMO_NEEDS = 2200;

const FEATURES = [
  {
    icon: Utensils,
    title: "Log calories",
    text: "Add what you eat in seconds and fix entries any time.",
  },
  {
    icon: Dumbbell,
    title: "Log workouts",
    text: "Record each session and the calories it burned.",
  },
  { icon: Scale, title: "Track weight", text: "Weigh in and keep a history against your goal." },
  {
    icon: LineChart,
    title: "See progress",
    text: "Simple graphs for weight, food, workouts and net calories.",
  },
];

function Index() {
  useSignedInRedirect();
  const [eaten, setEaten] = useState(1700);
  const balance = eaten - DEMO_NEEDS;
  const state = fatState(eaten, balance);
  const weekly = weeklyChangeLb(balance);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Logo className="min-w-0 text-lg" />
        <Link
          to="/auth"
          className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-10 pt-6 md:grid-cols-2 md:pt-14">
          <div className="animate-fade-up">
            <p className="text-sm font-semibold tracking-widest text-primary uppercase">
              Calories you can see
            </p>
            <h1 className="mt-3 text-5xl leading-[1.02] font-extrabold text-balance sm:text-6xl">
              Know if today burned fat or built it.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Follow Through Fit turns your food, workouts and weight into one clear picture, so you
              always know which way you're heading.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02]"
              >
                Start tracking free
              </Link>
            </div>
          </div>

          <div className="animate-fade-up rounded-3xl border border-border bg-card p-6">
            <div className="flex justify-center">
              <StatusPill state={state} />
            </div>
            <FatVisual state={state} balance={balance} className="mx-auto mt-2 h-64 w-auto" />
            <p className="text-center font-display text-2xl font-bold tabular-nums">
              {formatSigned(weekly, 1)} lb
              <span className="ml-1.5 text-sm font-medium text-muted-foreground">
                per week at this pace
              </span>
            </p>
            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <label htmlFor="demo-eaten" className="text-muted-foreground">
                  Try it: calories eaten today
                </label>
                <span className="font-semibold tabular-nums">{formatCal(eaten)}</span>
              </div>
              <Slider
                id="demo-eaten"
                aria-label="Calories eaten today"
                className="mt-3"
                min={1000}
                max={3400}
                step={50}
                value={[eaten]}
                onValueChange={(v) => setEaten(v[0] ?? eaten)}
              />
              <p className="mt-3 text-xs text-muted-foreground">
                Example for someone whose body uses about {formatCal(DEMO_NEEDS)} calories a day.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-border bg-card p-5">
              <f.icon className="size-5 text-primary" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-bold">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
