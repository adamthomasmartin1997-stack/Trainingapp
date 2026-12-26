"use client";

import Link from "next/link";
import { Button, Chip, ErrorNote, Loading } from "@/components/ui";
import { useActivePlan, useExercises, useInstallStarterSplit } from "@/lib/data/hooks";
import { BackupCard } from "./backup-card";

export function PlansView() {
  const plan = useActivePlan();
  const exercises = useExercises();
  const install = useInstallStarterSplit();

  if (plan.isPending || exercises.isPending) return <Loading />;
  if (plan.error) return <ErrorNote error={plan.error} />;
  const names = new Map((exercises.data ?? []).map((e) => [e.id, e.name]));

  return (
    <div className="flex flex-col gap-4">
      {plan.data ? (
        <>
          <div className="card overflow-hidden">
            <div className="stripe h-2" />
            <div className="p-4">
              <div className="label">Your split · repeats in order</div>
              <div className="display mt-1 text-3xl uppercase">{plan.data.name}</div>
              {plan.data.notes && <p className="mt-1 text-sm text-muted">{plan.data.notes}</p>}
            </div>
          </div>
          {plan.data.days.map((d) => (
            <section key={d.id} className="card">
              <header className="flex items-center justify-between border-b border-line px-3 py-2.5">
                <h2 className="display text-2xl uppercase">{d.label}</h2>
                <Link href={`/log?day=${d.id}`} className="text-[13px] font-bold text-accent">Log →</Link>
              </header>
              <ul className="divide-y divide-line">
                {d.plan_day_exercises.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="font-semibold">{names.get(x.exercise_id)}</span>
                    <Chip>
                      {x.target_sets ?? 3} × {x.rep_min && x.rep_max ? (x.rep_min === x.rep_max ? x.rep_min : `${x.rep_min}–${x.rep_max}`) : "time"}
                    </Chip>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-xs text-muted">Editing plans and adding blocks (e.g. a half-marathon plan) comes in a later step.</p>
        </>
      ) : (
        <div className="card p-4">
          <div className="display text-3xl uppercase">No split yet</div>
          <p className="mt-1 text-sm text-muted">Start from your Lower / Upper / Full split. You can change it later.</p>
          <Button variant="primary" className="mt-3 w-full" disabled={install.isPending} onClick={() => install.mutate()}>
            Use my Lower / Upper / Full
          </Button>
          <ErrorNote error={install.error} />
        </div>
      )}
      <Link href="/plans/exercises" className="card flex items-center justify-between p-4">
        <div>
          <div className="display text-2xl uppercase">Exercise library</div>
          <div className="text-sm text-muted">{exercises.data?.length ?? 0} exercises · add your own</div>
        </div>
        <span className="text-xl text-muted">→</span>
      </Link>
      <BackupCard />
    </div>
  );
}
