import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCal, lastDays, shortDay } from "@/lib/calories";
import {
  HISTORY_DAYS,
  useDeleteFood,
  useDeleteWeight,
  useDeleteWorkout,
  useFit,
  useLogWeight,
  useSaveFood,
  useSaveWorkout,
  type FoodEntry,
  type Workout,
} from "@/lib/fit-data";

type LogTab = "food" | "workouts" | "weight";

export const Route = createFileRoute("/_authenticated/_shell/log")({
  validateSearch: (s: Record<string, unknown>): { tab?: LogTab } => {
    const t = s["tab"];
    return t === "workouts" || t === "weight" || t === "food" ? { tab: t } : {};
  },
  head: () => ({
    meta: [
      { title: "Log — Follow Through Fit" },
      { name: "description", content: "Log calories, workouts and your body weight." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Log — Follow Through Fit" },
      { property: "og:description", content: "Log calories, workouts and your body weight." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LogPage,
});

function parseAmount(value: string, min: number, max: number): number | null {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n >= min && n <= max ? n : null;
}

function LogPage() {
  const { tab = "food" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const fit = useFit();
  const [date, setDate] = useState(fit.today);
  const minDate = lastDays(HISTORY_DAYS, fit.today)[0] ?? fit.today;
  const isToday = date === fit.today;
  const dayLabel = isToday ? "today" : `on ${shortDay(date)}`;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Log</h1>
        <div className="space-y-1">
          <Label htmlFor="log-date" className="text-xs text-muted-foreground">
            Day
          </Label>
          <Input
            id="log-date"
            type="date"
            className="h-10 w-auto"
            value={date}
            min={minDate}
            max={fit.today}
            onChange={(e) => {
              const v = e.target.value;
              if (v && v >= minDate && v <= fit.today) setDate(v);
            }}
          />
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) =>
          void navigate({ to: ".", search: { tab: v as LogTab }, replace: true })
        }
      >
        <TabsList className="grid h-11 w-full grid-cols-3">
          <TabsTrigger value="food" className="h-9">
            Calories
          </TabsTrigger>
          <TabsTrigger value="workouts" className="h-9">
            Workouts
          </TabsTrigger>
          <TabsTrigger value="weight" className="h-9">
            Weight
          </TabsTrigger>
        </TabsList>

        <TabsContent value="food" className="mt-4">
          <FoodTab
            date={date}
            dayLabel={dayLabel}
            entries={fit.food.filter((f) => f.entry_date === date)}
          />
        </TabsContent>
        <TabsContent value="workouts" className="mt-4">
          <WorkoutTab
            date={date}
            dayLabel={dayLabel}
            entries={fit.workouts.filter((w) => w.entry_date === date)}
          />
        </TabsContent>
        <TabsContent value="weight" className="mt-4">
          <WeightTab date={date} dayLabel={dayLabel} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-3xl border border-border bg-card p-5">{children}</section>;
}

function Total({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-secondary px-4 py-3">
      <span className="min-w-0 text-sm text-muted-foreground">{label}</span>
      <span className="shrink-0 font-display text-2xl font-bold tabular-nums">
        {value} <span className="text-sm font-medium text-muted-foreground">{unit}</span>
      </span>
    </div>
  );
}

function EntryRow({
  title,
  detail,
  amount,
  onEdit,
  onDelete,
}: {
  title: string;
  detail?: string | undefined;
  amount: string;
  onEdit?: (() => void) | undefined;
  onDelete: () => void;
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        {detail && <p className="truncate text-xs text-muted-foreground">{detail}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="mr-1 font-semibold tabular-nums">{amount}</span>
        {onEdit && (
          <Button variant="ghost" size="icon" aria-label={`Edit ${title}`} onClick={onEdit}>
            <Pencil />
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label={`Delete ${title}`} onClick={onDelete}>
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

function FoodTab({
  date,
  dayLabel,
  entries,
}: {
  date: string;
  dayLabel: string;
  entries: FoodEntry[];
}) {
  const save = useSaveFood();
  const remove = useDeleteFood();
  const [label, setLabel] = useState("");
  const [calories, setCalories] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<FoodEntry | null>(null);
  const total = entries.reduce((sum, e) => sum + e.calories, 0);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    const n = parseAmount(calories, 1, 20000);
    if (n == null) return setError("Enter calories between 1 and 20,000.");
    setError(null);
    save.mutate(
      { entry_date: date, label: label.trim().slice(0, 120), calories: Math.round(n) },
      {
        onSuccess: () => {
          setLabel("");
          setCalories("");
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <Panel>
        <form onSubmit={handleAdd} className="space-y-3" noValidate>
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="food-label">What did you eat?</Label>
              <Input
                id="food-label"
                className="h-11"
                placeholder="e.g. Chicken salad"
                maxLength={120}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="food-calories">Calories</Label>
              <Input
                id="food-calories"
                className="h-11"
                inputMode="numeric"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={save.isPending}>
            Add calories
          </Button>
        </form>
      </Panel>

      <Panel>
        <Total label={`Calories consumed ${dayLabel}`} value={formatCal(total)} unit="cal" />
        {entries.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nothing logged {dayLabel} yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                title={entry.label || "Food"}
                amount={`${formatCal(entry.calories)} cal`}
                onEdit={() => setEditing(entry)}
                onDelete={() => remove.mutate(entry.id)}
              />
            ))}
          </ul>
        )}
      </Panel>

      {editing && (
        <EditDialog
          key={editing.id}
          title="Edit calorie entry"
          nameLabel="What did you eat?"
          amountLabel="Calories"
          name={editing.label}
          amount={editing.calories}
          nameRequired={false}
          pending={save.isPending}
          onClose={() => setEditing(null)}
          onSave={(name, amount) =>
            save.mutate(
              { id: editing.id, entry_date: editing.entry_date, label: name, calories: amount },
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      )}
    </div>
  );
}

function WorkoutTab({
  date,
  dayLabel,
  entries,
}: {
  date: string;
  dayLabel: string;
  entries: Workout[];
}) {
  const save = useSaveWorkout();
  const remove = useDeleteWorkout();
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("");
  const [calories, setCalories] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Workout | null>(null);
  const total = entries.reduce((sum, e) => sum + e.calories_burned, 0);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    const n = parseAmount(calories, 1, 20000);
    const mins = minutes.trim() === "" ? null : parseAmount(minutes, 1, 1440);
    if (!trimmed) return setError("Give the workout a name.");
    if (n == null) return setError("Enter calories burned between 1 and 20,000.");
    if (minutes.trim() !== "" && mins == null)
      return setError("Minutes must be between 1 and 1,440.");
    setError(null);
    save.mutate(
      {
        entry_date: date,
        name: trimmed.slice(0, 120),
        calories_burned: Math.round(n),
        duration_min: mins == null ? null : Math.round(mins),
      },
      {
        onSuccess: () => {
          setName("");
          setMinutes("");
          setCalories("");
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <Panel>
        <form onSubmit={handleAdd} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="workout-name">Workout</Label>
            <Input
              id="workout-name"
              className="h-11"
              placeholder="e.g. Morning run"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="workout-minutes">Minutes (optional)</Label>
              <Input
                id="workout-minutes"
                className="h-11"
                inputMode="numeric"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workout-calories">Calories burned</Label>
              <Input
                id="workout-calories"
                className="h-11"
                inputMode="numeric"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={save.isPending}>
            Add workout
          </Button>
        </form>
      </Panel>

      <Panel>
        <Total label={`Calories burned ${dayLabel}`} value={formatCal(total)} unit="cal" />
        {entries.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No workouts logged {dayLabel} yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                title={entry.name}
                detail={entry.duration_min ? `${entry.duration_min} min` : undefined}
                amount={`${formatCal(entry.calories_burned)} cal`}
                onEdit={() => setEditing(entry)}
                onDelete={() => remove.mutate(entry.id)}
              />
            ))}
          </ul>
        )}
      </Panel>

      {editing && (
        <EditDialog
          key={editing.id}
          title="Edit workout"
          nameLabel="Workout"
          amountLabel="Calories burned"
          name={editing.name}
          amount={editing.calories_burned}
          nameRequired
          pending={save.isPending}
          onClose={() => setEditing(null)}
          onSave={(newName, amount) =>
            save.mutate(
              {
                id: editing.id,
                entry_date: editing.entry_date,
                name: newName,
                calories_burned: amount,
                duration_min: editing.duration_min,
              },
              { onSuccess: () => setEditing(null) },
            )
          }
        />
      )}
    </div>
  );
}

function WeightTab({ date, dayLabel }: { date: string; dayLabel: string }) {
  const { weights, currentWeight, goalWeight } = useFit();
  const log = useLogWeight();
  const remove = useDeleteWeight();
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);
  const history = [...weights].reverse();

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    const n = parseAmount(weight, 50, 1000);
    if (n == null) return setError("Enter a weight between 50 and 1,000 lb.");
    setError(null);
    log.mutate(
      { entry_date: date, weight_lb: Math.round(n * 10) / 10 },
      { onSuccess: () => setWeight("") },
    );
  }

  return (
    <div className="space-y-4">
      <Panel>
        <form onSubmit={handleAdd} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="weight-value">Body weight {dayLabel} (lb)</Label>
            <Input
              id="weight-value"
              className="h-11"
              inputMode="decimal"
              placeholder={currentWeight == null ? "" : String(currentWeight)}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={log.isPending}>
            Save weight
          </Button>
        </form>
      </Panel>

      <Panel>
        <h2 className="text-lg font-bold">Weight history</h2>
        {goalWeight != null && (
          <p className="text-sm text-muted-foreground">Goal: {goalWeight} lb</p>
        )}
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No weigh-ins yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {history.map((w, i) => {
              const prev = history[i + 1];
              const diff = prev ? Math.round((w.weight_lb - prev.weight_lb) * 10) / 10 : null;
              return (
                <EntryRow
                  key={w.id}
                  title={shortDay(w.entry_date)}
                  detail={
                    diff == null || diff === 0
                      ? undefined
                      : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} lb since last weigh-in`
                  }
                  amount={`${w.weight_lb} lb`}
                  onDelete={() => remove.mutate(w.id)}
                />
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function EditDialog({
  title,
  nameLabel,
  amountLabel,
  name: initialName,
  amount: initialAmount,
  nameRequired,
  pending,
  onClose,
  onSave,
}: {
  title: string;
  nameLabel: string;
  amountLabel: string;
  name: string;
  amount: number;
  nameRequired: boolean;
  pending: boolean;
  onClose: () => void;
  onSave: (name: string, amount: number) => void;
}) {
  const [name, setName] = useState(initialName);
  const [amount, setAmount] = useState(String(initialAmount));
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const n = parseAmount(amount, 1, 20000);
    if (nameRequired && !name.trim()) return setError("Please enter a name.");
    if (n == null) return setError("Enter calories between 1 and 20,000.");
    onSave(name.trim().slice(0, 120), Math.round(n));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Change the details and save.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="edit-name">{nameLabel}</Label>
            <Input
              id="edit-name"
              className="h-11"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-amount">{amountLabel}</Label>
            <Input
              id="edit-amount"
              className="h-11"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={pending}>
            Save changes
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
