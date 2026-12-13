import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Activity, Home, LineChart, PlusCircle, Settings } from "lucide-react";

import { Logo } from "@/components/fit/logo";
import {
  foodQuery,
  isProfileComplete,
  profileQuery,
  weightsQuery,
  workoutsQuery,
} from "@/lib/fit-data";

export const Route = createFileRoute("/_authenticated/_shell")({
  beforeLoad: async ({ context }) => {
    const profile = await context.queryClient.ensureQueryData(profileQuery);
    if (!isProfileComplete(profile)) throw redirect({ to: "/onboarding" });
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(foodQuery),
      context.queryClient.ensureQueryData(workoutsQuery),
      context.queryClient.ensureQueryData(weightsQuery),
    ]);
  },
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
      Loading your numbers…
    </div>
  ),
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm text-muted-foreground">We couldn&apos;t load your data. {error instanceof Error ? error.message : ""}</p>
      <button
        onClick={reset}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </div>
  ),
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center text-sm">Page not found.</div>
  ),
  component: Shell,
});

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/log", label: "Log", icon: PlusCircle },
  { to: "/body", label: "Body", icon: Activity },
  { to: "/progress", label: "Progress", icon: LineChart },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function Shell() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <Link to="/dashboard" className="min-w-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors hover:text-foreground"
                inactiveProps={{ className: "text-muted-foreground" }}
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pt-6 pb-28 md:pb-12">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors"
              inactiveProps={{ className: "text-muted-foreground" }}
              activeProps={{ className: "text-primary" }}
            >
              <n.icon className="size-5" aria-hidden="true" />
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
