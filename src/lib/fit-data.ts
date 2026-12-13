import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import {
  calorieBalance,
  dailyNeeds,
  dailyTotals,
  fatState,
  lastDays,
  localDate,
  trend,
  weeklyChangeLb,
} from "@/lib/calories";

export const HISTORY_DAYS = 30;

async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("You are signed out. Please sign in again.");
  return id;
}

function since(days: number): string {
  return lastDays(days, localDate())[0] ?? localDate();
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const id = await requireUserId();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, age, height_in, weight_lb, goal_weight_lb, activity_level")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const foodQuery = queryOptions({
  queryKey: ["food"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("food_entries")
      .select("id, entry_date, label, calories, created_at")
      .gte("entry_date", since(HISTORY_DAYS))
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const workoutsQuery = queryOptions({
  queryKey: ["workouts"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("workouts")
      .select("id, entry_date, name, calories_burned, duration_min, created_at")
      .gte("entry_date", since(HISTORY_DAYS))
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const weightsQuery = queryOptions({
  queryKey: ["weights"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("weight_logs")
      .select("id, entry_date, weight_lb")
      .gte("entry_date", since(365))
      .order("entry_date", { ascending: true });
    if (error) throw error;
    return data;
  },
});

export type FoodEntry = Awaited<ReturnType<NonNullable<typeof foodQuery.queryFn>>>[number];
export type Workout = Awaited<ReturnType<NonNullable<typeof workoutsQuery.queryFn>>>[number];
export type WeightLog = Awaited<ReturnType<NonNullable<typeof weightsQuery.queryFn>>>[number];

export function isProfileComplete(
  p: {
    name: string;
    age: number | null;
    height_in: number | null;
    weight_lb: number | null;
  } | null,
): boolean {
  return !!p && p.name.trim() !== "" && p.age != null && p.height_in != null && p.weight_lb != null;
}

/** Everything the signed-in screens show, derived from the four queries. */
export function useFit() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: food } = useSuspenseQuery(foodQuery);
  const { data: workouts } = useSuspenseQuery(workoutsQuery);
  const { data: weights } = useSuspenseQuery(weightsQuery);

  const today = localDate();
  const currentWeight = weights.at(-1)?.weight_lb ?? profile?.weight_lb ?? null;
  const needs =
    dailyNeeds({
      age: profile?.age ?? null,
      heightIn: profile?.height_in ?? null,
      weightLb: currentWeight,
      activityLevel: profile?.activity_level ?? "light",
    }) ?? 2000;

  const totals = dailyTotals(lastDays(HISTORY_DAYS, today), food, workouts);
  const todayTotal = totals.at(-1) ?? { date: today, consumed: 0, burned: 0, net: 0 };
  const balance = calorieBalance(todayTotal.net, needs);
  const state = fatState(todayTotal.consumed, balance);

  return {
    profile,
    food,
    workouts,
    weights,
    today,
    currentWeight,
    goalWeight: profile?.goal_weight_lb ?? null,
    needs,
    totals,
    todayTotal,
    balance,
    state,
    weeklyChange: state === "empty" ? 0 : weeklyChangeLb(balance),
    week: trend(totals.slice(-7), needs),
  };
}

function useFitMutation<T>(
  fn: (input: T) => Promise<void>,
  keys: readonly (readonly string[])[],
  success: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      toast.success(success);
    },
    onError: (e: unknown) => {
      console.error(e);
      toast.error("That didn't save. Please try again.");
    },
  });
}

export type FoodInput = { id?: string; entry_date: string; label: string; calories: number };

export function useSaveFood() {
  return useFitMutation<FoodInput>(
    async ({ id, ...row }) => {
      const { error } = id
        ? await supabase.from("food_entries").update(row).eq("id", id)
        : await supabase.from("food_entries").insert(row);
      if (error) throw error;
    },
    [["food"]],
    "Calories saved",
  );
}

export function useDeleteFood() {
  return useFitMutation<string>(
    async (id) => {
      const { error } = await supabase.from("food_entries").delete().eq("id", id);
      if (error) throw error;
    },
    [["food"]],
    "Entry removed",
  );
}

export type WorkoutInput = {
  id?: string;
  entry_date: string;
  name: string;
  calories_burned: number;
  duration_min: number | null;
};

export function useSaveWorkout() {
  return useFitMutation<WorkoutInput>(
    async ({ id, ...row }) => {
      const { error } = id
        ? await supabase.from("workouts").update(row).eq("id", id)
        : await supabase.from("workouts").insert(row);
      if (error) throw error;
    },
    [["workouts"]],
    "Workout saved",
  );
}

export function useDeleteWorkout() {
  return useFitMutation<string>(
    async (id) => {
      const { error } = await supabase.from("workouts").delete().eq("id", id);
      if (error) throw error;
    },
    [["workouts"]],
    "Workout removed",
  );
}

async function upsertWeight(entry_date: string, weight_lb: number) {
  const user_id = await requireUserId();
  const { error } = await supabase
    .from("weight_logs")
    .upsert({ user_id, entry_date, weight_lb }, { onConflict: "user_id,entry_date" });
  if (error) throw error;
}

export function useLogWeight() {
  return useFitMutation<{ entry_date: string; weight_lb: number }>(
    ({ entry_date, weight_lb }) => upsertWeight(entry_date, weight_lb),
    [["weights"]],
    "Weight saved",
  );
}

export function useDeleteWeight() {
  return useFitMutation<string>(
    async (id) => {
      const { error } = await supabase.from("weight_logs").delete().eq("id", id);
      if (error) throw error;
    },
    [["weights"]],
    "Weight entry removed",
  );
}

export type ProfileInput = {
  name: string;
  age: number;
  height_in: number;
  weight_lb: number;
  goal_weight_lb: number;
  activity_level: string;
};

/** Saves the profile and records the weight for today when it changed. */
export function useSaveProfile() {
  return useFitMutation<ProfileInput & { logWeight: boolean }>(
    async ({ logWeight, ...profile }) => {
      const id = await requireUserId();
      const { error } = await supabase
        .from("profiles")
        .upsert({ id, ...profile, updated_at: new Date().toISOString() });
      if (error) throw error;
      if (logWeight) await upsertWeight(localDate(), profile.weight_lb);
    },
    [["profile"], ["weights"]],
    "Profile saved",
  );
}

export function useResetData() {
  return useFitMutation<void>(
    async () => {
      const id = await requireUserId();
      const results = await Promise.all([
        supabase.from("food_entries").delete().eq("user_id", id),
        supabase.from("workouts").delete().eq("user_id", id),
        supabase.from("weight_logs").delete().eq("user_id", id),
      ]);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    },
    [["food"], ["workouts"], ["weights"]],
    "All logged data was cleared",
  );
}
