"use client";

import { useMemo, useState } from "react";
import type { Exercise } from "@/lib/data/hooks";
import { normaliseName } from "@/parser/exercise-name";

/** Search-as-you-type list of exercises (names and aliases). */
export function ExercisePicker({
  exercises,
  onPick,
  exclude = [],
}: {
  exercises: Exercise[];
  onPick: (e: Exercise) => void;
  exclude?: string[];
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const nq = normaliseName(q);
    return exercises.filter(
      (e) =>
        !exclude.includes(e.id) &&
        (!nq || [e.name, ...e.aliases].some((n) => normaliseName(n).includes(nq))),
    );
  }, [q, exercises, exclude]);

  return (
    <div className="flex flex-col gap-2 pb-2">
      <input
        type="search"
        placeholder="Search, e.g. incline or Db row"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="h-11 w-full rounded-lg border border-line px-3 outline-none focus:border-accent"
        autoFocus
      />
      <ul className="flex flex-col">
        {list.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onPick(e)}
              className="flex w-full items-center justify-between border-b border-line py-3 text-left"
            >
              <span className="font-semibold">{e.name}</span>
              <span className="text-xs text-muted">{e.owner_id ? "yours" : e.equipment}</span>
            </button>
          </li>
        ))}
        {!list.length && <li className="py-4 text-sm text-muted">No match. Add it from Plans → Exercise library.</li>}
      </ul>
    </div>
  );
}
