"use client";

import Link from "next/link";
import { Button, ErrorNote, Loading, UpArrow } from "@/components/ui";
import { useDeleteWorkout, useExercises, useProfile, useWorkouts } from "@/lib/data/hooks";
import { formatSets, workoutDirections } from "@/lib/training/logic";
import { kgTo } from "@/lib/units";

export function HistoryView() {
  const workouts = useWorkouts();
  const exercises = useExercises();
  const profile = useProfile();
  const del = useDeleteWorkout();

  if (workouts.isPending || exercises.isPending) return <Loading />;
  if (workouts.error) return <ErrorNote error={workouts.error} />;

  const unit = profile.data?.weight_unit ?? "kg";
  const fmtLoad = (kg: number) => `${Number(kgTo(kg, unit).toFixed(1))}${unit}`;
  const names = new Map((exercises.data ?? []).map((e) => [e.id, e.name]));
  const all = workouts.data ?? [];

  if (!all.length) {
    return (
      <p className="text-sm text-muted">
        Nothing logged yet. <Link href="/log" className="font-bold text-accent">Log your first session</Link>.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <span><UpArrow kind="weight" /> heavier than last time</span>
        <span><UpArrow kind="reps" /> more reps</span>
      </p>
      {all.map((w) => {
        const dirs = workoutDirections(w, all);
        return (
          <article key={w.id} className="card overflow-hidden">
            <header className="flex items-baseline justify-between gap-2 border-b border-line px-3 py-2.5">
              <div>
                <span className="display text-2xl uppercase">{w.split_label ?? "Session"}</span>
                {w.split_session_number && <span className="ml-2 text-xs font-bold text-muted">#{w.split_session_number}</span>}
              </div>
              <time className="text-sm text-muted" dateTime={w.performed_on}>
                {new Date(`${w.performed_on}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
              </time>
            </header>
            <ul className="divide-y divide-line">
              {w.workout_exercises.filter((we) => !we.skipped).map((we) => {
                const dir = dirs.get(we.exercise_id);
                return (
                  <li key={we.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-sm font-semibold">{names.get(we.exercise_id) ?? "Exercise"}</span>
                    <span className="flex shrink-0 items-center gap-2 text-sm text-muted">
                      {formatSets(we.sets, fmtLoad)}
                      {dir && <UpArrow kind={dir} />}
                    </span>
                  </li>
                );
              })}
            </ul>
            {w.workout_exercises.some((we) => we.skipped) && (
              <p className="border-t border-line px-3 py-2 text-xs text-muted">
                Skipped:{" "}
                {w.workout_exercises.filter((we) => we.skipped).map((we) => names.get(we.exercise_id)).join(", ")}
              </p>
            )}
            {w.notes && <p className="border-t border-line px-3 py-2 text-sm text-muted">{w.notes}</p>}
            <div className="flex justify-end px-2 pb-1">
              <Button
                variant="ghost"
                onClick={() => confirm("Delete this session?") && del.mutate(w.id)}
                disabled={del.isPending}
              >
                Delete
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
