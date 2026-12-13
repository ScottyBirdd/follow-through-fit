import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";

import { Logo } from "@/components/fit/logo";
import { ProfileForm } from "@/components/fit/profile-form";
import { profileQuery, useSaveProfile } from "@/lib/fit-data";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your profile — Follow Through Fit" },
      {
        name: "description",
        content: "Tell Follow Through Fit about you to personalise your numbers.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set up your profile — Follow Through Fit" },
      {
        property: "og:description",
        content: "Tell Follow Through Fit about you to personalise your numbers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-6 text-sm text-destructive">{error instanceof Error ? error.message : "Something went wrong."}</p>
  ),
  notFoundComponent: () => <p className="p-6 text-sm">Page not found.</p>,
  component: Onboarding,
});

function Onboarding() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const save = useSaveProfile();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background px-5 py-8">
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <Logo className="text-lg" />
        <h1 className="mt-8 text-3xl font-extrabold">Let's set you up</h1>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          These details let us estimate how many calories your body uses each day.
        </p>
        <ProfileForm
          initial={{
            name: profile?.name ?? "",
            age: profile?.age ?? null,
            height_in: profile?.height_in ?? null,
            weight_lb: profile?.weight_lb ?? null,
            goal_weight_lb: profile?.goal_weight_lb ?? null,
            activity_level: profile?.activity_level ?? "light",
          }}
          submitLabel="Start tracking"
          pending={save.isPending}
          onSubmit={(values) =>
            save.mutate(
              { ...values, logWeight: true },
              { onSuccess: () => void navigate({ to: "/dashboard", replace: true }) },
            )
          }
        />
      </div>
    </div>
  );
}
