// The in-progress log, kept in the browser (localStorage) until it is saved.
import { z } from "zod";
import { parseData, type Intent, type ParsedLine } from "@/parser/line";
import { toKg, type WeightUnit } from "@/lib/units";

export type DraftSet = { load: string; reps: string; secs: string };

export type DraftExercise = {
  key: string;
  exerciseId: string;
  name: string;
  measure: "weight_reps" | "reps" | "time";
  loadType: string;
  targetSets: number | null;
  repMin: number | null;
  repMax: number | null;
  /** The plan's progression rule for this exercise (null = the user's setting or the default). */
  planRuleId?: string | null;
  sets: DraftSet[];
  shorthand: string;
  intents: Intent[];
  intentNote: string | null;
  notes: string;
  skipped: boolean;
  dropLast: boolean;
};

export type Draft = {
  version: 1;
  clientId: string;
  performedOn: string;
  planDayId: string | null;
  enrollmentId: string | null;
  splitLabel: string | null;
  notes: string;
  exercises: DraftExercise[];
  index: number;
};

export const emptySet = (): DraftSet => ({ load: "", reps: "", secs: "" });

export function newDraftExercise(
  ex: { id: string; name: string; measure: DraftExercise["measure"]; load_type: string },
  target: {
    target_sets: number | null;
    rep_min: number | null;
    rep_max: number | null;
    progression_rule_id?: string | null;
  } = { target_sets: 3, rep_min: null, rep_max: null },
  /** Rows to start with (the engine's suggested set count). */
  rows?: number,
): DraftExercise {
  const n = Math.max(1, rows ?? target.target_sets ?? 3);
  return {
    key: crypto.randomUUID(),
    exerciseId: ex.id,
    name: ex.name,
    measure: ex.measure,
    loadType: ex.load_type,
    targetSets: target.target_sets,
    repMin: target.rep_min,
    repMax: target.rep_max,
    planRuleId: target.progression_rule_id ?? null,
    sets: Array.from({ length: n }, emptySet),
    shorthand: "",
    intents: [],
    intentNote: null,
    notes: "",
    skipped: false,
    dropLast: false,
  };
}

/** Applies a parsed shorthand line ("32kg 10 9 7 up weight") to an exercise. */
export function applyShorthand(ex: DraftExercise, text: string, unit: WeightUnit): DraftExercise {
  const parsed: Omit<ParsedLine, "name"> = parseData(text, {
    defaultSets: ex.targetSets ?? 3,
    repMax: ex.repMax ?? undefined,
  });
  const show = (kg: number | null) =>
    kg === null ? "" : String(Number((unit === "kg" ? kg : kg * 2.2046226218).toFixed(2)));
  const sets = parsed.sets.length
    ? parsed.sets.map((s) => ({
        load: show(s.load_kg),
        reps: s.reps == null ? "" : String(s.reps),
        secs: s.duration_s == null ? "" : String(s.duration_s),
      }))
    : ex.sets;
  return {
    ...ex,
    shorthand: text,
    sets,
    intents: parsed.intents.length ? parsed.intents : ex.intents,
    intentNote: parsed.intentNote ?? ex.intentNote,
    notes: parsed.note ? [ex.notes, parsed.note].filter(Boolean).join("; ") : ex.notes,
    dropLast: parsed.sets.some((s) => s.set_type === "drop"),
  };
}

const n = (s: string) => {
  const v = Number(s.trim().replace(",", "."));
  return s.trim() === "" || Number.isNaN(v) ? null : v;
};

/** A set counts as done if any of its numbers is filled in. */
export const setIsFilled = (s: DraftSet) => [s.load, s.reps, s.secs].some((x) => x.trim() !== "");

export const savePayloadSchema = z.object({
  client_id: z.uuid(),
  performed_on: z.iso.date(),
  plan_day_id: z.uuid().nullable(),
  enrollment_id: z.uuid().nullable(),
  split_label: z.string().nullable(),
  notes: z.string(),
  source: z.enum(["manual", "shorthand"]),
  exercises: z.array(
    z.object({
      exercise_id: z.uuid(),
      position: z.number().int().min(0),
      notes: z.string(),
      skipped: z.boolean(),
      raw_text: z.string(),
      next_session_intent: z.array(z.enum(["up_weight", "up_reps", "add_set"])),
      intent_note: z.string().nullable(),
      suggestion_snapshot: z.record(z.string(), z.unknown()).nullable(),
      sets: z.array(
        z.object({
          set_index: z.number().int().min(0),
          load_kg: z.number().min(0).max(1000).nullable(),
          reps: z.number().int().min(0).max(500).nullable(),
          duration_s: z.number().int().min(0).max(86400).nullable(),
          set_type: z.enum(["working", "drop"]),
        }),
      ),
    }),
  ),
});
export type SavePayload = z.infer<typeof savePayloadSchema>;

/**
 * Turns the draft into the save_workout payload: kg, filled sets only, positions in order.
 * `snapshots` holds what the engine suggested for each exercise (by draft key), so
 * overrides can be worked out later by comparing it with what was logged.
 */
export function draftToPayload(d: Draft, unit: WeightUnit, snapshots?: Map<string, object | null>): SavePayload {
  return savePayloadSchema.parse({
    client_id: d.clientId,
    performed_on: d.performedOn,
    plan_day_id: d.planDayId,
    enrollment_id: d.enrollmentId,
    split_label: d.splitLabel,
    notes: d.notes.trim(),
    source: d.exercises.some((e) => e.shorthand.trim()) ? "shorthand" : "manual",
    exercises: d.exercises.map((e, position) => {
      const filled = e.skipped ? [] : e.sets.filter(setIsFilled);
      return {
        exercise_id: e.exerciseId,
        position,
        notes: e.notes.trim(),
        skipped: e.skipped || filled.length === 0,
        raw_text: e.shorthand.trim(),
        next_session_intent: e.intents,
        intent_note: e.intentNote,
        suggestion_snapshot: (snapshots?.get(e.key) as Record<string, unknown> | undefined) ?? null,
        sets: filled.map((s, set_index) => {
          const load = n(s.load);
          const reps = n(s.reps);
          const secs = n(s.secs);
          return {
            set_index,
            load_kg: load === null ? null : Math.round(toKg(load, unit) * 100) / 100,
            reps: reps === null ? null : Math.round(reps),
            duration_s: secs === null ? null : Math.round(secs),
            set_type: e.dropLast && set_index === filled.length - 1 ? "drop" : "working",
          };
        }),
      };
    }),
  });
}

const KEY = "training-log:draft";
const EVENT = "training-log:draft-change";

function read(raw: string | null): Draft | null {
  try {
    const d = raw ? (JSON.parse(raw) as Draft) : null;
    return d?.version === 1 ? d : null;
  } catch {
    return null;
  }
}

export function loadDraft(): Draft | null {
  return read(localStorage.getItem(KEY));
}
export function storeDraft(d: Draft | null) {
  if (d) localStorage.setItem(KEY, JSON.stringify(d));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}
export function clearDraft(clientId?: string) {
  if (!clientId || loadDraft()?.clientId === clientId) storeDraft(null);
}

/** For useSyncExternalStore: the raw stored draft, updated across tabs too. */
export const draftStore = {
  subscribe(onChange: () => void) {
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  },
  getSnapshot: () => localStorage.getItem(KEY),
  getServerSnapshot: () => null,
  parse: read,
};
