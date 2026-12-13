import { describe, expect, it } from "vitest";

import {
  calorieBalance,
  dailyNeeds,
  dailyTotals,
  fatState,
  lastDays,
  netCalories,
  statusText,
  trend,
  weeklyChangeLb,
} from "@/lib/calories";

describe("calorie maths", () => {
  it("net calories = consumed - burned", () => {
    expect(netCalories(2000, 500)).toBe(1500);
  });

  it("estimates daily needs from the profile", () => {
    expect(dailyNeeds({ age: 30, heightIn: 70, weightLb: 180, activityLevel: "light" })).toBe(2337);
    expect(
      dailyNeeds({ age: null, heightIn: 70, weightLb: 180, activityLevel: "light" }),
    ).toBeNull();
  });

  it("a deficit shows fat loss mode and a weekly loss", () => {
    const balance = calorieBalance(netCalories(2000, 500), 2000);
    expect(balance).toBe(-500);
    expect(weeklyChangeLb(balance)).toBe(-1);
    expect(statusText(fatState(2000, balance))).toBe("Fat Loss Mode Activated");
  });

  it("a surplus shows surplus detected and a weekly gain", () => {
    const balance = calorieBalance(netCalories(3000, 0), 2500);
    expect(weeklyChangeLb(balance)).toBe(1);
    expect(statusText(fatState(3000, balance))).toBe("Calorie Surplus Detected");
  });

  it("a day with no food logged is not judged", () => {
    expect(fatState(0, -2000)).toBe("empty");
  });

  it("totals each day and skips unlogged days in the trend", () => {
    const days = lastDays(3, "2026-03-02");
    expect(days).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
    const totals = dailyTotals(
      days,
      [
        { entry_date: "2026-03-01", calories: 1200 },
        { entry_date: "2026-03-01", calories: 800 },
        { entry_date: "2026-03-02", calories: 1500 },
      ],
      [{ entry_date: "2026-03-02", calories_burned: 300 }],
    );
    expect(totals[0]).toEqual({ date: "2026-02-28", consumed: 0, burned: 0, net: 0 });
    expect(totals[1]?.net).toBe(2000);
    expect(totals[2]?.net).toBe(1200);
    const t = trend(totals, 2000);
    expect(t.loggedDays).toBe(2);
    expect(t.avgBalance).toBe(-400);
    expect(t.weeklyChangeLb).toBe(-0.8);
    expect(t.fatChangeLb).toBe(-0.2);
  });
});
