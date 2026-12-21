"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDraft } from "@/lib/training/use-draft";
import { ExercisePicker } from "@/components/exercise-picker";
import { Button, Chip, ErrorNote, Loading, Sheet, Toggle, UpArrow } from "@/components/ui";
import {
  useActivePlan,
  useExercises,
  useProfile,
  useSaveWorkout,
  useWorkouts,
  type ActivePlan,
  type Exercise,
} from "@/lib/data/hooks";
import {
  applyShorthand,
  clearDraft,
  draftToPayload,
  emptySet,
  newDraftExercise,
  setIsFilled,
  type Draft,
  type DraftExercise,
  type SavePayload,
} from "@/lib/training/draft";
import { formatSets, lastTime, liftDirection, nextSplitDay, todayISO, type LastTime } from "@/lib/training/logic";
import type { LoggedWorkout, PlanDay } from "@/lib/training/types";
import { kgTo, type WeightUnit } from "@/lib/units";
import type { Intent } from "@/parser/line";

const INTENTS: { id: Intent; label: string }[] = [
  { id: "up_weight", label: "Up weight" },
  { id: "up_reps", label: "Up reps" },
  { id: "add_set", label: "Add set" },
];
const intentLabel = (i: string) => INTENTS.find((x) => x.id === i)?.label ?? i;

const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function startDraft(plan: ActivePlan | null, day: PlanDay | null, exercises: Exercise[]): Draft {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  return {
    version: 1,
    clientId: crypto.randomUUID(),
    performedOn: todayISO(),
    planDayId: day?.id ?? null,
    enrollmentId: day ? (plan?.enrollmentId ?? null) : null,
    splitLabel: day?.label ?? null,
    notes: "",
    index: 0,
    exercises: (day?.plan_day_exercises ?? []).flatMap((pde) => {
      const ex = byId.get(pde.exercise_id);
      return ex ? [newDraftExercise(ex, pde)] : [];
    }),
  };
}

export function LogFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const plan = useActivePlan();
  const exercises = useExercises();
  const workouts = useWorkouts();
  const profile = useProfile();
  const save = useSaveWorkout();
  const unit: WeightUnit = profile.data?.weight_unit ?? "kg";

  // The draft lives in this browser (autosaved on every change) until it is saved.
  const { draft, hydrated, update, set: setDraft } = useDraft();
  const [mode, setMode] = useState<"exercise" | "finish" | "saved">("exercise");
  const [saved, setSaved] = useState<{ draft: Draft; payload: SavePayload } | null>(null);

  const ready = hydrated && plan.data !== undefined && exercises.data && workouts.data;

  const begin = useCallback(
    (day: PlanDay | null) => {
      if (!exercises.data) return;
      setDraft(startDraft(plan.data ?? null, day, exercises.data));
      router.replace("/log");
    },
    [exercises.data, plan.data, router, setDraft],
  );

  // /log?day=<id> from Today's "Log this session" starts a new log, unless one is open.
  const dayParam = params.get("day");
  useEffect(() => {
    if (!ready || !dayParam || draft) return;
    const day = plan.data?.days.find((d) => d.id === dayParam) ?? null;
    if (day) begin(day);
  }, [ready, dayParam, draft, plan.data, begin]);

  if (!ready) return <Loading />;

  if (mode === "saved" && saved) {
    return (
      <SavedSummary
        saved={saved}
        status={save.status}
        error={save.error}
        unit={unit}
        workouts={workouts.data!}
        onRetry={() => save.mutate(saved.payload, { onSuccess: () => clearDraft(saved.draft.clientId) })}
        onDone={() => router.push("/")}
      />
    );
  }

  if (!draft) {
    return <DayPicker plan={plan.data ?? null} workouts={workouts.data!} onPick={begin} />;
  }

  if (mode === "finish") {
    return (
      <FinishScreen
        draft={draft}
        unit={unit}
        update={update}
        onBack={() => setMode("exercise")}
        onSave={() => {
          const payload = draftToPayload(draft, unit);
          setSaved({ draft, payload });
          setMode("saved");
          save.mutate(payload, { onSuccess: () => clearDraft(draft.clientId) });
        }}
      />
    );
  }

  return (
    <ExerciseScreen
      draft={draft}
      update={update}
      unit={unit}
      library={exercises.data!}
      workouts={workouts.data!}
      onFinish={() => setMode("finish")}
      onDiscard={() => clearDraft()}
    />
  );
}

// ---------------------------------------------------------------- day picker

function DayPicker({
  plan,
  workouts,
  onPick,
}: {
  plan: ActivePlan | null;
  workouts: LoggedWorkout[];
  onPick: (day: PlanDay | null) => void;
}) {
  const next = plan ? nextSplitDay(plan.days, workouts) : null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="label">Log a session</div>
        <h1 className="display mt-1 text-5xl uppercase leading-none">Which day?</h1>
      </div>
      {!plan && (
        <p className="text-sm text-muted">
          No split yet. <Link href="/plans" className="font-bold text-accent">Set one up in Plans</Link>, or log a
          session from scratch.
        </p>
      )}
      {plan?.days.map((d) => {
        const done = workouts.filter((w) => w.plan_day_id === d.id).length;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => onPick(d)}
            className={`card flex items-center justify-between p-4 text-left ${d.id === next?.id ? "border-2 border-accent" : ""}`}
          >
            <div>
              <div className="display text-3xl uppercase leading-none">{d.label}</div>
              <div className="mt-1 text-sm text-muted">
                {d.plan_day_exercises.length} exercises · session {done + 1}
              </div>
            </div>
            {d.id === next?.id && <Chip tone="up">Next up</Chip>}
          </button>
        );
      })}
      <Button onClick={() => onPick(null)}>Empty session (pick exercises as you go)</Button>
    </div>
  );
}

// ----------------------------------------------------------- exercise screen

function ExerciseScreen({
  draft,
  update,
  unit,
  library,
  workouts,
  onFinish,
  onDiscard,
}: {
  draft: Draft;
  update: (fn: (d: Draft) => Draft) => void;
  unit: WeightUnit;
  library: Exercise[];
  workouts: LoggedWorkout[];
  onFinish: () => void;
  onDiscard: () => void;
}) {
  const [sheet, setSheet] = useState<null | "list" | "add" | "swap">(null);
  const index = Math.min(draft.index, Math.max(0, draft.exercises.length - 1));
  const ex = draft.exercises[index];
  const libById = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);

  const setEx = (fn: (e: DraftExercise) => DraftExercise) =>
    update((d) => ({ ...d, exercises: d.exercises.map((e, i) => (i === index ? fn(e) : e)) }));
  const go = (i: number) => update((d) => ({ ...d, index: i }));

  const addExercise = (e: Exercise) => {
    update((d) => ({ ...d, exercises: [...d.exercises, newDraftExercise(e)], index: d.exercises.length }));
    setSheet(null);
  };
  const swapExercise = (e: Exercise) => {
    setEx((old) => ({ ...newDraftExercise(e, { target_sets: old.targetSets, rep_min: old.repMin, rep_max: old.repMax }), key: old.key }));
    setSheet(null);
  };
  const removeExercise = () =>
    update((d) => ({
      ...d,
      exercises: d.exercises.filter((_, i) => i !== index),
      index: Math.max(0, Math.min(index, d.exercises.length - 2)),
    }));

  const header = (
    <div className="flex items-center justify-between">
      <Link href="/" className="h-9 text-[13px] font-bold leading-9 text-muted">← Today</Link>
      <button type="button" onClick={() => setSheet("list")} className="h-9 text-[13px] font-bold text-muted">
        {draft.splitLabel ?? "Session"} · {draft.exercises.length ? `${index + 1}/${draft.exercises.length}` : "empty"} ▾
      </button>
    </div>
  );

  const sheets = (
    <>
      <Sheet open={sheet === "list"} onClose={() => setSheet(null)} title="This session">
        <ol className="flex flex-col">
          {draft.exercises.map((e, i) => {
            const n = e.sets.filter(setIsFilled).length;
            return (
              <li key={e.key}>
                <button
                  type="button"
                  onClick={() => {
                    go(i);
                    setSheet(null);
                  }}
                  className={`flex w-full items-center justify-between border-b border-line py-3 text-left ${i === index ? "font-bold" : ""}`}
                >
                  <span>{i + 1}. {e.name}</span>
                  <span className="text-xs text-muted">{e.skipped ? "skipped" : n ? `${n} sets` : ""}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-2 py-3">
          <Button onClick={() => setSheet("add")}>+ Add exercise</Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (confirm("Discard this log? Nothing has been saved.")) onDiscard();
            }}
          >
            Discard log
          </Button>
        </div>
      </Sheet>
      <Sheet open={sheet === "add"} onClose={() => setSheet(null)} title="Add exercise">
        <ExercisePicker exercises={library} onPick={addExercise} />
      </Sheet>
      <Sheet open={sheet === "swap"} onClose={() => setSheet(null)} title="Swap for">
        <ExercisePicker exercises={library} onPick={swapExercise} exclude={ex ? [ex.exerciseId] : []} />
      </Sheet>
    </>
  );

  if (!ex) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <h1 className="display text-5xl uppercase leading-none">Add your first exercise</h1>
        <ExercisePicker exercises={library} onPick={addExercise} />
        {sheets}
      </div>
    );
  }

  const last = lastTime(ex.exerciseId, draft.planDayId, workouts, draft.clientId);
  const lib = libById.get(ex.exerciseId);
  const showLoad = ex.measure === "weight_reps" && ex.loadType !== "bodyweight";
  const showReps = ex.measure !== "time";
  const showSecs = ex.measure === "time";
  const placeholder = (i: number) => (last ? (last.sets[i] ?? last.sets[last.sets.length - 1]) : undefined);
  const fmtLoad = (kg: number) => `${Number(kgTo(kg, unit).toFixed(1))}${unit}`;
  const target =
    ex.repMin && ex.repMax
      ? `${ex.targetSets ?? ex.sets.length} × ${ex.repMin === ex.repMax ? ex.repMin : `${ex.repMin}–${ex.repMax}`}`
      : ex.targetSets
        ? `${ex.targetSets} sets`
        : null;
  const isLast = index === draft.exercises.length - 1;

  return (
    <div className="flex flex-col gap-4">
      {header}

      <div>
        <div className="flex flex-wrap items-center gap-2">
          {target && <Chip>{target}</Chip>}
          {lib?.load_type === "per_dumbbell" && <Chip>per hand</Chip>}
          {ex.skipped && <Chip tone="navy">Skipped</Chip>}
        </div>
        <h1 className="display mt-2 text-[44px] uppercase leading-[0.95]">{ex.name}</h1>
      </div>

      <LastTimeCard last={last} fmtLoad={fmtLoad} />

      {!ex.skipped && (
        <>
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-[28px_1fr_1fr_32px] items-center gap-2 px-0.5">
              <span />
              <span className="label text-center">{showLoad ? unit : showSecs ? "" : ""}</span>
              <span className="label text-center">{showSecs ? "seconds" : "reps"}</span>
              <span />
            </div>
            {ex.sets.map((s, i) => {
              const ph = placeholder(i);
              return (
                <div key={i} className="grid grid-cols-[28px_1fr_1fr_32px] items-center gap-2">
                  <span className="display text-center text-xl text-faint">{i + 1}</span>
                  {showLoad ? (
                    <input
                      aria-label={`Set ${i + 1} weight`}
                      inputMode="decimal"
                      enterKeyHint="next"
                      className="numin"
                      placeholder={ph?.load_kg != null ? String(Number(kgTo(ph.load_kg, unit).toFixed(1))) : ""}
                      value={s.load}
                      onChange={(e) => setEx((x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, load: e.target.value } : y)) }))}
                    />
                  ) : (
                    <span className="text-center text-sm text-muted">{showSecs ? "" : "bodyweight"}</span>
                  )}
                  {showReps ? (
                    <input
                      aria-label={`Set ${i + 1} reps`}
                      inputMode="numeric"
                      enterKeyHint="next"
                      className="numin"
                      placeholder={ph?.reps != null ? String(ph.reps) : ""}
                      value={s.reps}
                      onChange={(e) => setEx((x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, reps: e.target.value } : y)) }))}
                    />
                  ) : (
                    <input
                      aria-label={`Set ${i + 1} seconds`}
                      inputMode="numeric"
                      enterKeyHint="next"
                      className="numin"
                      placeholder={ph?.duration_s != null ? String(ph.duration_s) : ""}
                      value={s.secs}
                      onChange={(e) => setEx((x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, secs: e.target.value } : y)) }))}
                    />
                  )}
                  <button
                    type="button"
                    aria-label={`Remove set ${i + 1}`}
                    onClick={() => setEx((x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }))}
                    className="h-8 text-lg text-faint"
                  >
                    ×
                  </button>
                </div>
              );
            })}
            <div className="flex gap-2">
              <Button onClick={() => setEx((x) => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? emptySet()) }] }))}>
                + Add set
              </Button>
              {last && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    setEx((x) => ({
                      ...x,
                      sets: last.sets.map((s) => ({
                        load: s.load_kg == null ? "" : String(Number(kgTo(s.load_kg, unit).toFixed(1))),
                        reps: s.reps == null ? "" : String(s.reps),
                        secs: s.duration_s == null ? "" : String(s.duration_s),
                      })),
                    }))
                  }
                >
                  Same as last time
                </Button>
              )}
            </div>
          </div>

          <ShorthandInput key={ex.key} value={ex.shorthand} onApply={(text) => setEx((x) => applyShorthand(x, text, unit))} />

          <div>
            <div className="label">Next time</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {INTENTS.map((t) => (
                <Toggle
                  key={t.id}
                  on={ex.intents.includes(t.id)}
                  onClick={() =>
                    setEx((x) => ({
                      ...x,
                      intents: x.intents.includes(t.id) ? x.intents.filter((i) => i !== t.id) : [...x.intents, t.id],
                    }))
                  }
                >
                  {t.label}
                </Toggle>
              ))}
            </div>
            {ex.intentNote && <p className="mt-1 text-xs text-muted">You wrote: “{ex.intentNote}”</p>}
          </div>

          <input
            aria-label="Notes"
            className="txtin"
            placeholder="Notes (keep form, seat 4…)"
            value={ex.notes}
            onChange={(e) => setEx((x) => ({ ...x, notes: e.target.value }))}
          />
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setEx((x) => ({ ...x, skipped: !x.skipped }))}>{ex.skipped ? "Unskip" : "Skip"}</Button>
        <Button onClick={() => setSheet("swap")}>Swap</Button>
        <Button onClick={removeExercise}>Remove</Button>
        <Button onClick={() => setSheet("add")}>+ Exercise</Button>
      </div>

      <div className="mt-2 grid grid-cols-[1fr_2fr] gap-2">
        <Button variant="outline" className="h-14" disabled={index === 0} onClick={() => go(index - 1)}>
          ← Back
        </Button>
        {isLast ? (
          <Button variant="primary" onClick={onFinish}>Finish</Button>
        ) : (
          <Button variant="primary" onClick={() => go(index + 1)}>Next exercise →</Button>
        )}
      </div>
      {sheets}
    </div>
  );
}

function ShorthandInput({ value, onApply }: { value: string; onApply: (text: string) => void }) {
  const [text, setText] = useState(value);
  const apply = () => text.trim() && text !== value && onApply(text);
  return (
    <div>
      <label htmlFor="shorthand" className="label">Or type it your way</label>
      <input
        id="shorthand"
        className="txtin mt-1"
        placeholder="32kg 10 9 7 up weight"
        autoCapitalize="none"
        autoCorrect="off"
        enterKeyHint="done"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
      />
    </div>
  );
}

function LastTimeCard({ last, fmtLoad }: { last: LastTime | null; fmtLoad: (kg: number) => string }) {
  if (!last) {
    return (
      <div className="rounded-[10px] bg-soft p-3 text-sm text-muted">First time logging this one.</div>
    );
  }
  return (
    <div className="rounded-[10px] bg-soft p-3">
      <div className="label">
        Last time · {shortDate(last.workout.performed_on)}
        {!last.sameDay && last.workout.split_label ? ` · ${last.workout.split_label}` : ""}
      </div>
      <div className="display mt-0.5 text-[26px] leading-tight">{formatSets(last.sets, fmtLoad)}</div>
      {(last.intents.length > 0 || last.intentNote) && (
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          You noted:
          {last.intents.map((i) => (
            <Chip key={i} tone="up">{intentLabel(i)}</Chip>
          ))}
          {last.intentNote && <span>“{last.intentNote}”</span>}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------- finish + save

function FinishScreen({
  draft,
  unit,
  update,
  onBack,
  onSave,
}: {
  draft: Draft;
  unit: WeightUnit;
  update: (fn: (d: Draft) => Draft) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const done = draft.exercises.filter((e) => !e.skipped && e.sets.some(setIsFilled));
  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="h-9 self-start text-[13px] font-bold text-muted">
        ← Back to exercises
      </button>
      <div>
        <div className="label">{draft.splitLabel ?? "Session"}</div>
        <h1 className="display mt-1 text-5xl uppercase leading-none">Save session</h1>
      </div>
      <label className="flex flex-col gap-1">
        <span className="label">Date trained</span>
        <input
          type="date"
          max={todayISO()}
          value={draft.performedOn}
          onChange={(e) => e.target.value && update((d) => ({ ...d, performedOn: e.target.value }))}
          className="h-12 rounded-lg border border-line px-3"
        />
      </label>
      <ul className="card divide-y divide-line">
        {draft.exercises.map((e) => {
          const filled = e.sets.filter(setIsFilled);
          return (
            <li key={e.key} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span className="text-sm font-semibold">{e.name}</span>
              <span className="text-right text-sm text-muted">
                {e.skipped || !filled.length ? "skipped" : `${filled.length} sets`}
              </span>
            </li>
          );
        })}
      </ul>
      <textarea
        aria-label="Session notes"
        placeholder="Session notes (short on time, add incline curls?…)"
        value={draft.notes}
        onChange={(e) => update((d) => ({ ...d, notes: e.target.value }))}
        className="min-h-20 rounded-lg border border-dashed border-line p-3 outline-none focus:border-solid focus:border-accent"
      />
      <Button variant="primary" disabled={!done.length} onClick={onSave}>
        Save {done.length} exercise{done.length === 1 ? "" : "s"}
      </Button>
      {!done.length && <p className="text-center text-sm text-muted">Fill in at least one set first.</p>}
      <p className="text-center text-xs text-muted">Weights in {unit}. Your log is kept on this phone until it saves.</p>
    </div>
  );
}

function SavedSummary({
  saved,
  status,
  error,
  unit,
  workouts,
  onRetry,
  onDone,
}: {
  saved: { draft: Draft; payload: SavePayload };
  status: "idle" | "pending" | "success" | "error";
  error: unknown;
  unit: WeightUnit;
  workouts: LoggedWorkout[];
  onRetry: () => void;
  onDone: () => void;
}) {
  const { draft, payload } = saved;
  const fmtLoad = (kg: number) => `${Number(kgTo(kg, unit).toFixed(1))}${unit}`;
  const names = new Map(draft.exercises.map((e) => [e.exerciseId, e.name]));
  const rows = payload.exercises.filter((e) => !e.skipped);
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-[10px] bg-navy text-white">
        <div className="stripe h-2" />
        <div className="p-4">
          <div className="label !text-peach">
            {status === "success" ? "Saved" : status === "error" ? "Not saved yet" : "Saving…"}
          </div>
          <div className="display mt-1 text-4xl uppercase">{draft.splitLabel ?? "Session"} logged</div>
          <div className="text-sm text-white/70">{shortDate(draft.performedOn)} · {rows.length} exercises</div>
        </div>
      </div>
      {status === "error" && (
        <div className="flex flex-col gap-2">
          <ErrorNote error={error} />
          <p className="text-sm text-muted">Your log is still on this phone. Try again when you have signal.</p>
          <Button variant="navy" onClick={onRetry}>Try again</Button>
        </div>
      )}
      <ul className="card divide-y divide-line">
        {rows.map((e) => {
          const prev = lastTime(e.exercise_id, draft.planDayId, workouts, draft.clientId);
          const sets = e.sets.map((s) => ({ ...s, set_type: s.set_type }));
          const dir = prev ? liftDirection(sets, prev.sets) : null;
          return (
            <li key={e.position} className="px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{names.get(e.exercise_id)}</span>
                {dir && <UpArrow kind={dir} />}
              </div>
              <div className="text-sm text-muted">{formatSets(sets, fmtLoad)}</div>
              {e.next_session_intent.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {e.next_session_intent.map((i) => (
                    <Chip key={i} tone="up">Next time: {intentLabel(i).toLowerCase()}</Chip>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Button variant="primary" onClick={onDone} disabled={status === "pending"}>Done</Button>
    </div>
  );
}
