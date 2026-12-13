import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut, Trash2 } from "lucide-react";

import { ProfileForm } from "@/components/fit/profile-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatCal } from "@/lib/calories";
import { useFit, useResetData, useSaveProfile } from "@/lib/fit-data";

export const Route = createFileRoute("/_authenticated/_shell/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Follow Through Fit" },
      { name: "description", content: "Edit your profile and goals, or reset your data." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Settings — Follow Through Fit" },
      { property: "og:description", content: "Edit your profile and goals, or reset your data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile, currentWeight, needs } = useFit();
  const { user } = Route.useRouteContext();
  const save = useSaveProfile();
  const reset = useResetData();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-3xl font-extrabold">Settings</h1>

      <section className="rounded-3xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Profile and goals</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          With these details, your body uses about {formatCal(needs)} calories a day.
        </p>
        <ProfileForm
          key={`${currentWeight ?? ""}-${profile?.goal_weight_lb ?? ""}`}
          initial={{
            name: profile?.name ?? "",
            age: profile?.age ?? null,
            height_in: profile?.height_in ?? null,
            weight_lb: currentWeight,
            goal_weight_lb: profile?.goal_weight_lb ?? null,
            activity_level: profile?.activity_level ?? "light",
          }}
          submitLabel="Save changes"
          pending={save.isPending}
          onSubmit={(values) =>
            save.mutate({ ...values, logWeight: values.weight_lb !== currentWeight })
          }
        />
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Reset data</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Clears every food entry, workout and weigh-in. Your profile and goals stay.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="mt-4 h-11" disabled={reset.isPending}>
              <Trash2 aria-hidden="true" />
              Reset my data
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset all logged data?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes your food entries, workouts and weight history. It can't be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => reset.mutate()}>Yes, reset</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Account</h2>
        <p className="mt-1 truncate text-sm text-muted-foreground">Signed in as {user.email}</p>
        <Button variant="outline" className="mt-4 h-11" onClick={() => void handleSignOut()}>
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </section>
    </div>
  );
}
