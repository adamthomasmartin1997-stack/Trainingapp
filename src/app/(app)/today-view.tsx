"use client";

import Link from "next/link";
import { Button, ErrorNote, Loading } from "@/components/ui";
import { useActivePlan, useExercises, useInstallStarterSplit, useProfile, useWorkouts } from "@/lib/data/hooks";
import { useDraft } from "@/lib/training/use-draft";
import { formatSets, lastTime, nextSplitDay, todayISO, weekOf, workoutDirections } from "@/lib/training/logic";
import { kgTo } from "@/lib/units";

export function TodayView() {
  const plan = useActivePlan();
  const workouts = useWorkouts();
  const exercises = useExercises();
  const profile = useProfile();
  const install = useInstallStarterSplit();
  const { draft } = useDraft();

  if (plan.isPending || workouts.isPending || exercises.isPending) return <Loading />;
  const error = plan.error ?? workouts.error ?? exercises.error;
  if (error) return <ErrorNote error={error} />;

  const unit = profile.data?.weight_unit ?? "kg";
  const fmtLoad = (kg: number) => `${Number(kgTo(kg, unit).toFixed(1))}${unit}`;
  const all = workouts.data ?? [];
  const names = new Map((exercises.data ?? []).map((e) => [e.id, e.name]));
  const today = todayISO();
  const week = weekOf(today);
  const thisWeek = all.filter((w) => week.includes(w.performed_on));
  const movedUp = thisWeek.reduce(
    (n, w) => n + [...workoutDirections(w, all).values()].filter(Boolean).length,
    0,
  );
  const days = plan.data?.days ?? [];
  const next = plan.data ? nextSplitDay(days, all) : null;
  const sessionNo = next ? all.filter((w) => w.plan_day_id === next.id).length + 1 : 0;
  const nextIdx = next ? days.findIndex((d) => d.id === next.id) : -1;
  const comingUp = nextIdx >= 0 ? [1, 2].map((k) => days[(nextIdx + k) % days.length]).filter((d) => d.id !== next?.id) : [];

  return (
    <div className="flex flex-col gap-4">
      {/* Week strip: filled = trained that day */}
      <div className="grid grid-cols-7 gap-1.5">
        {week.map((d) => {
          const done = all.some((w) => w.performed_on === d);
          const isToday = d === today;
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span className={`text-[11px] font-bold ${isToday ? "text-accent" : "text-muted"}`}>
                {new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "narrow" })}
              </span>
              <span
                className={`display flex h-9 w-full items-center justify-center rounded-md text-lg ${
                  done ? "bg-navy text-white" : isToday ? "border-2 border-accent" : "border border-line text-muted"
                }`}
              >
                {Number(d.slice(8))}
              </span>
            </div>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-[10px] bg-navy text-white">
        <div className="stripe h-2" />
        <div className="flex flex-col gap-3 p-4">
          {next ? (
            <>
              <div>
                <div className="label !text-peach">Next session</div>
                <div className="display mt-1 text-[44px] uppercase leading-none">{next.label}</div>
                <div className="text-sm text-white/70">Session {sessionNo} · {next.plan_day_exercises.length} exercises</div>
              </div>
              <ul className="flex flex-col gap-1.5">
                {next.plan_day_exercises.slice(0, 4).map((pde) => {
                  const lt = lastTime(pde.exercise_id, next.id, all);
                  const up = lt?.intents.includes("up_weight") || lt?.intents.includes("up_reps");
                  return (
                    <li key={pde.id} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-semibold">
                        {up && <span className="mr-1 text-peach" aria-label="you noted to go up">↑</span>}
                        {names.get(pde.exercise_id)}
                      </span>
                      <span className="shrink-0 text-white/70">{lt ? formatSets(lt.sets, fmtLoad) : "new"}</span>
                    </li>
                  );
                })}
              </ul>
              {draft ? (
                <Link href="/log" className="display flex h-14 items-center justify-center rounded-lg bg-accent text-[22px] tracking-[0.04em]">
                  Resume your {draft.splitLabel ?? ""} log
                </Link>
              ) : (
                <Link href={`/log?day=${next.id}`} className="display flex h-14 items-center justify-center rounded-lg bg-accent text-[22px] tracking-[0.04em]">
                  Log this session
                </Link>
              )}
            </>
          ) : (
            <>
              <div>
                <div className="label !text-peach">Get started</div>
                <div className="display mt-1 text-4xl uppercase">Set up your split</div>
                <p className="mt-1 text-sm text-white/70">
                  Lower / Upper / Full with your exercises, 8–12 reps on accessories and 6–8 on Full-day compounds.
                  You can change it later.
                </p>
              </div>
              <Button variant="primary" disabled={install.isPending} onClick={() => install.mutate()}>
                {install.isPending ? "Setting up…" : "Use my Lower / Upper / Full"}
              </Button>
              <ErrorNote error={install.error} />
              <Link href="/log" className="text-center text-sm font-bold text-white/80">Or log a session from scratch</Link>
            </>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <div className="card p-3">
          <div className="display text-4xl leading-none">{thisWeek.length}</div>
          <div className="label mt-1">Sessions this week</div>
        </div>
        <div className="card p-3">
          <div className="display text-4xl leading-none text-up">{movedUp}</div>
          <div className="label mt-1">Lifts moved up</div>
        </div>
      </div>

      {comingUp.length > 0 && (
        <div>
          <div className="label">Coming up</div>
          <ul className="mt-1 flex flex-col">
            {comingUp.map((d) => (
              <li key={d.id} className="flex justify-between border-b border-line py-2.5 text-sm">
                <span className="font-semibold">{d.label}</span>
                <span className="text-muted">{d.plan_day_exercises.length} exercises</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
