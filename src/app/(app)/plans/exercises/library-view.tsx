"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Button, Chip, ErrorNote, Loading, Sheet, Toggle } from "@/components/ui";
import { useCreateExercise, useExercises, useMuscleGroups, type NewExercise } from "@/lib/data/hooks";
import { normaliseName } from "@/parser/exercise-name";

const EQUIPMENT = ["barbell", "dumbbell", "cable", "machine", "bodyweight", "kettlebell", "band", "other"] as const;
const LOAD_TYPES = [
  { id: "barbell_total", label: "Total weight (bar + plates)" },
  { id: "per_dumbbell", label: "Per hand (dumbbells)" },
  { id: "machine_stack", label: "Machine / cable stack" },
  { id: "bodyweight", label: "Bodyweight" },
  { id: "bodyweight_plus", label: "Bodyweight + added weight" },
] as const;
const DEFAULT_LOAD: Record<string, string> = {
  barbell: "barbell_total", dumbbell: "per_dumbbell", kettlebell: "per_dumbbell", cable: "machine_stack",
  machine: "machine_stack", bodyweight: "bodyweight", band: "bodyweight", other: "machine_stack",
};
const DEFAULT_INC: Record<string, string> = {
  barbell_total: "2.5", per_dumbbell: "2", machine_stack: "4", bodyweight: "", bodyweight_plus: "2.5",
};

const formSchema = z.object({
  name: z.string().trim().min(1, "Give it a name").max(80),
  equipment: z.enum(EQUIPMENT),
  load_type: z.enum(LOAD_TYPES.map((l) => l.id) as [string, ...string[]]),
  measure: z.enum(["weight_reps", "reps", "time"]),
  increment: z.string().refine((s) => s === "" || Number(s) > 0, "Increment must be a positive number"),
  primary: z.array(z.string()).min(1, "Pick at least one main muscle"),
  secondary: z.array(z.string()),
});

export function LibraryView() {
  const exercises = useExercises();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const list = useMemo(() => {
    const nq = normaliseName(q);
    return (exercises.data ?? []).filter(
      (e) => !nq || [e.name, ...e.aliases].some((n) => normaliseName(n).includes(nq)),
    );
  }, [q, exercises.data]);

  if (exercises.isPending) return <Loading />;
  if (exercises.error) return <ErrorNote error={exercises.error} />;

  return (
    <div className="flex flex-col gap-3">
      <Link href="/plans" className="h-9 text-[13px] font-bold leading-9 text-muted">← Plans</Link>
      <div className="flex gap-2">
        <input
          type="search"
          placeholder="Search exercises"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 flex-1 rounded-lg border border-line px-3 outline-none focus:border-accent"
        />
        <Button variant="navy" className="h-11" onClick={() => setAdding(true)}>+ New</Button>
      </div>
      <ul className="card divide-y divide-line">
        {list.map((e) => (
          <li key={e.id} className="px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{e.name}</span>
              {e.owner_id ? <Chip tone="pr">Yours</Chip> : <span className="text-xs text-muted">{e.equipment}</span>}
            </div>
            <div className="mt-0.5 text-xs text-muted">
              {e.muscles.filter((m) => m.role === "primary").map((m) => m.muscle_group_id.replace("_", " ")).join(", ")}
              {e.default_increment_kg ? ` · +${e.default_increment_kg} kg` : ""}
              {e.aliases.length ? ` · also “${e.aliases.slice(0, 2).join("”, “")}”` : ""}
            </div>
          </li>
        ))}
      </ul>
      <Sheet open={adding} onClose={() => setAdding(false)} title="New exercise">
        <NewExerciseForm onDone={() => setAdding(false)} />
      </Sheet>
    </div>
  );
}

function NewExerciseForm({ onDone }: { onDone: () => void }) {
  const muscles = useMuscleGroups();
  const create = useCreateExercise();
  const [name, setName] = useState("");
  const [equipment, setEquipment] = useState<(typeof EQUIPMENT)[number]>("dumbbell");
  const [loadType, setLoadType] = useState("per_dumbbell");
  const [measure, setMeasure] = useState<NewExercise["measure"]>("weight_reps");
  const [increment, setIncrement] = useState("2");
  const [primary, setPrimary] = useState<string[]>([]);
  const [secondary, setSecondary] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const submit = () => {
    const parsed = formSchema.safeParse({ name, equipment, load_type: loadType, measure, increment, primary, secondary });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    create.mutate(
      {
        name: parsed.data.name,
        equipment: parsed.data.equipment,
        load_type: parsed.data.load_type,
        measure: parsed.data.measure,
        default_increment_kg: parsed.data.increment ? Number(parsed.data.increment) : null,
        primary: parsed.data.primary,
        secondary: parsed.data.secondary,
      },
      { onSuccess: onDone },
    );
  };

  const select = "h-11 w-full rounded-lg border border-line bg-surface px-3";
  return (
    <div className="flex flex-col gap-3 pb-2">
      <label className="flex flex-col gap-1">
        <span className="label">Name</span>
        <input className={select} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Incline DB curl" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="label">Equipment</span>
          <select
            className={select}
            value={equipment}
            onChange={(e) => {
              const eq = e.target.value as (typeof EQUIPMENT)[number];
              setEquipment(eq);
              setLoadType(DEFAULT_LOAD[eq]);
              setIncrement(DEFAULT_INC[DEFAULT_LOAD[eq]]);
            }}
          >
            {EQUIPMENT.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Logged as</span>
          <select className={select} value={measure} onChange={(e) => setMeasure(e.target.value as NewExercise["measure"])}>
            <option value="weight_reps">Weight × reps</option>
            <option value="reps">Reps only</option>
            <option value="time">Time</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="label">Weight is</span>
        <select className={select} value={loadType} onChange={(e) => { setLoadType(e.target.value); setIncrement(DEFAULT_INC[e.target.value]); }}>
          {LOAD_TYPES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">Usual jump in kg</span>
        <input className={select} inputMode="decimal" value={increment} onChange={(e) => setIncrement(e.target.value)} />
      </label>
      {(["primary", "secondary"] as const).map((role) => (
        <div key={role}>
          <div className="label">{role === "primary" ? "Main muscles" : "Also works"}</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {(muscles.data ?? []).map((m) => (
              <Toggle
                key={m.id}
                on={(role === "primary" ? primary : secondary).includes(m.id)}
                onClick={() => (role === "primary" ? toggle(primary, setPrimary, m.id) : toggle(secondary, setSecondary, m.id))}
              >
                {m.name}
              </Toggle>
            ))}
          </div>
        </div>
      ))}
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <ErrorNote error={create.error} />
      <Button variant="primary" onClick={submit} disabled={create.isPending}>
        {create.isPending ? "Saving…" : "Add exercise"}
      </Button>
    </div>
  );
}
