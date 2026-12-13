// Pure calorie maths for Follow Through Fit. Weight in pounds, height in inches.

export type ActivityLevel = "sedentary" | "light" | "moderate" | "very_active";

export const ACTIVITY_LEVELS: {
  value: ActivityLevel;
  label: string;
  hint: string;
  factor: number;
}[] = [
  { value: "sedentary", label: "Mostly sitting", hint: "Desk job, little walking", factor: 1.2 },
  { value: "light", label: "Lightly active", hint: "On your feet some of the day", factor: 1.375 },
  { value: "moderate", label: "Active", hint: "Moving most of the day", factor: 1.55 },
  {
    value: "very_active",
    label: "Very active",
    hint: "Physical job or daily training",
    factor: 1.725,
  },
];

export const CALORIES_PER_POUND = 3500;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Estimated calories the body uses in a day (Mifflin-St Jeor, averaged across sexes). */
export function dailyNeeds(p: {
  age: number | null;
  heightIn: number | null;
  weightLb: number | null;
  activityLevel: string;
}): number | null {
  if (p.age == null || p.heightIn == null || p.weightLb == null) return null;
  const kg = p.weightLb * 0.45359237;
  const cm = p.heightIn * 2.54;
  const resting = 10 * kg + 6.25 * cm - 5 * p.age - 78;
  const factor = ACTIVITY_LEVELS.find((a) => a.value === p.activityLevel)?.factor ?? 1.375;
  return Math.round(resting * factor);
}

export function netCalories(consumed: number, burned: number): number {
  return consumed - burned;
}

/** Negative = deficit, positive = surplus. */
export function calorieBalance(net: number, needs: number): number {
  return net - needs;
}

export function weeklyChangeLb(dailyBalance: number): number {
  return round1((dailyBalance * 7) / CALORIES_PER_POUND);
}

export type FatState = "deficit" | "surplus" | "even" | "empty";

export function fatState(consumed: number, balance: number): FatState {
  if (consumed <= 0) return "empty";
  if (balance < 0) return "deficit";
  if (balance > 0) return "surplus";
  return "even";
}

export function statusText(state: FatState): string {
  switch (state) {
    case "deficit":
      return "Fat Loss Mode Activated";
    case "surplus":
      return "Calorie Surplus Detected";
    case "even":
      return "Holding Steady";
    case "empty":
      return "Log today's food to see your result";
  }
}

export function localDate(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function parseLocal(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

/** The n days ending on `today`, oldest first. */
export function lastDays(n: number, today: string): string[] {
  const end = parseLocal(today);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    out.push(localDate(d));
  }
  return out;
}

export function shortDay(date: string): string {
  return parseLocal(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function weekdayLetter(date: string): string {
  return parseLocal(date).toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2);
}

export type DayTotal = { date: string; consumed: number; burned: number; net: number };

export function dailyTotals(
  days: string[],
  food: { entry_date: string; calories: number }[],
  workouts: { entry_date: string; calories_burned: number }[],
): DayTotal[] {
  const eaten = new Map<string, number>();
  const burnt = new Map<string, number>();
  for (const f of food) eaten.set(f.entry_date, (eaten.get(f.entry_date) ?? 0) + f.calories);
  for (const w of workouts)
    burnt.set(w.entry_date, (burnt.get(w.entry_date) ?? 0) + w.calories_burned);
  return days.map((date) => {
    const consumed = eaten.get(date) ?? 0;
    const burned = burnt.get(date) ?? 0;
    return { date, consumed, burned, net: netCalories(consumed, burned) };
  });
}

/** Trend over the days that have food logged; days without food are skipped. */
export function trend(totals: DayTotal[], needs: number) {
  const logged = totals.filter((t) => t.consumed > 0);
  if (logged.length === 0) {
    return { loggedDays: 0, avgBalance: 0, weeklyChangeLb: 0, fatChangeLb: 0 };
  }
  const sum = logged.reduce((acc, t) => acc + calorieBalance(t.net, needs), 0);
  const avgBalance = Math.round(sum / logged.length);
  return {
    loggedDays: logged.length,
    avgBalance,
    weeklyChangeLb: weeklyChangeLb(avgBalance),
    fatChangeLb: round1(sum / CALORIES_PER_POUND),
  };
}

export function formatCal(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function formatSigned(n: number, digits = 0): string {
  const abs = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  if (n > 0) return `+${abs}`;
  if (n < 0) return `−${abs}`;
  return abs;
}

export function formatHeight(heightIn: number | null): string {
  if (heightIn == null) return "—";
  const ft = Math.floor(heightIn / 12);
  const inches = Math.round(heightIn - ft * 12);
  return `${ft}′ ${inches}″`;
}
