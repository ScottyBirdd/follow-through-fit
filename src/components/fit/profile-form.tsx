import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ACTIVITY_LEVELS } from "@/lib/calories";
import type { ProfileInput } from "@/lib/fit-data";

export type ProfileFormInitial = {
  name: string;
  age: number | null;
  height_in: number | null;
  weight_lb: number | null;
  goal_weight_lb: number | null;
  activity_level: string;
};

const str = (n: number | null) => (n == null ? "" : String(n));

export function ProfileForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
}: {
  initial: ProfileFormInitial;
  submitLabel: string;
  pending: boolean;
  onSubmit: (values: ProfileInput) => void;
}) {
  const [name, setName] = useState(initial.name);
  const [age, setAge] = useState(str(initial.age));
  const [feet, setFeet] = useState(
    initial.height_in == null ? "" : String(Math.floor(initial.height_in / 12)),
  );
  const [inches, setInches] = useState(
    initial.height_in == null ? "" : String(Math.round(initial.height_in % 12)),
  );
  const [weight, setWeight] = useState(str(initial.weight_lb));
  const [goal, setGoal] = useState(str(initial.goal_weight_lb));
  const [activity, setActivity] = useState(initial.activity_level);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const ageN = Number(age);
    const heightN = Number(feet) * 12 + Number(inches || 0);
    const weightN = Number(weight);
    const goalN = Number(goal);
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 80) return setError("Please enter your name.");
    if (!Number.isInteger(ageN) || ageN < 13 || ageN > 120)
      return setError("Age must be between 13 and 120.");
    if (!(heightN >= 36 && heightN <= 108)) return setError("Please enter a valid height.");
    if (!(weightN >= 50 && weightN <= 1000))
      return setError("Weight must be between 50 and 1,000 lb.");
    if (!(goalN >= 50 && goalN <= 1000))
      return setError("Goal weight must be between 50 and 1,000 lb.");
    setError(null);
    onSubmit({
      name: trimmed,
      age: ageN,
      height_in: heightN,
      weight_lb: Math.round(weightN * 10) / 10,
      goal_weight_lb: Math.round(goalN * 10) / 10,
      activity_level: activity,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="pf-name">Name</Label>
        <Input
          id="pf-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoComplete="name"
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pf-age">Age</Label>
          <Input
            id="pf-age"
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-feet">Height (ft)</Label>
          <Input
            id="pf-feet"
            inputMode="numeric"
            value={feet}
            onChange={(e) => setFeet(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-inches">Height (in)</Label>
          <Input
            id="pf-inches"
            inputMode="numeric"
            value={inches}
            onChange={(e) => setInches(e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pf-weight">Weight (lb)</Label>
          <Input
            id="pf-weight"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-goal">Goal weight (lb)</Label>
          <Input
            id="pf-goal"
            inputMode="decimal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pf-activity">Activity level</Label>
        <Select value={activity} onValueChange={setActivity}>
          <SelectTrigger id="pf-activity" className="h-auto py-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_LEVELS.map((a) => (
              <SelectItem key={a.value} value={a.value}>
                {a.label} · {a.hint}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Your day outside of workouts. Workouts are logged separately.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11 w-full" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
