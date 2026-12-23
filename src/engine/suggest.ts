// The progression engine: suggest(rule, history, prescription) → next session's target.
// Pure functions only. History is newest first. Manual intent flags beat the rule.
import {
  addSetParams,
  doubleParams,
  linearParams,
  percentTmParams,
  rpeParams,
  stallParams,
  type EngineSet,
  type Prescription,
  type Rule,
  type Session,
  type Suggestion,
} from "./types";

export type Format = (kg: number) => string;
const defaultFormat: Format = (kg) => `${kg} kg`;

// ------------------------------------------------------------------ helpers

/** Sets that count for progression: not warm-ups or drop sets. */
export const working = (sets: EngineSet[]) => sets.filter((s) => !s.set_type || s.set_type === "working");

/** Heaviest load used (null = all bodyweight). */
export function topLoad(sets: EngineSet[]): number | null {
  const loads = sets.map((s) => s.load_kg).filter((x): x is number => x !== null);
  return loads.length ? Math.max(...loads) : null;
}

/** Working sets done at the top load. */
export const atTop = (sets: EngineSet[]) => {
  const top = topLoad(sets);
  return sets.filter((s) => s.load_kg === top);
};

const tidy = (kg: number) => Math.round(kg * 100) / 100;
const repsOf = (sets: EngineSet[]) => sets.map((s) => s.reps ?? 0);
const slash = (sets: EngineSet[]) => repsOf(sets).join("/");
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Rounds down to a multiple of `step` (for deloads). */
export function roundDown(kg: number, step: number): number {
  return step > 0 ? tidy(Math.floor(kg / step + 1e-9) * step) : tidy(kg);
}
/** Rounds to the nearest multiple of `step` (for % of training max). */
export function roundTo(kg: number, step: number): number {
  return step > 0 ? tidy(Math.round(kg / step) * step) : tidy(kg);
}

/** Rep targets on the way up the range: 8 → 10 → 12. */
export function repLadder(min: number, max: number, step: number): number[] {
  const out: number[] = [];
  for (let r = min; r < max; r += step) out.push(r);
  out.push(max);
  return out;
}

function start(p: Prescription): Suggestion {
  const what =
    p.measure === "time" ? `${p.sets} sets` : `${p.sets} × ${p.repMin === p.repMax ? p.repMin : `${p.repMin}–${p.repMax}`}`;
  return {
    load: null,
    reps: p.measure === "time" ? null : p.repMin,
    sets: p.sets,
    kind: "start",
    levelUp: false,
    why:
      p.measure === "time"
        ? `First time: log how long you hold each of your ${p.sets} sets.`
        : p.loadType === "bodyweight" || p.loadType === "bodyweight_plus"
          ? `First time: aim for ${what}.`
          : `First time: pick a weight you can do for ${what}.`,
    source: "none",
  };
}


/** Load after one jump. Bodyweight + added weight starts at one increment. */
function plusOne(top: number | null, p: Prescription, increment = p.increment): number | null {
  if (top === null) return p.loadType === "bodyweight_plus" ? increment : null;
  return tidy(top + increment);
}

// -------------------------------------------------------------------- rules

/** Timed holds (planks): add 5 s once every set reached the target. */
function timed(last: Session, p: Prescription): Suggestion {
  const ws = working(last.sets);
  const secs = ws.map((s) => s.duration_s ?? 0);
  const lo = Math.min(...secs);
  const hi = Math.max(...secs);
  const target = lo === hi ? hi + 5 : hi;
  return {
    load: topLoad(ws),
    reps: null,
    duration_s: target,
    sets: Math.max(p.sets, ws.length),
    kind: "reps",
    levelUp: false,
    why: lo === hi ? `You held ${hi}s on every set → try ${target}s.` : `Bring every set up to ${hi}s.`,
    source: "rule",
  };
}

function double(history: Session[], p: Prescription, rawParams: unknown, fmt: Format): Suggestion {
  const params = doubleParams.parse(rawParams ?? {});
  const last = history[0];
  const ws = working(last.sets);
  if (p.measure === "time") return timed(last, p);

  const top = topLoad(ws);
  const tops = atTop(ws);
  const at = top === null ? "" : ` at ${fmt(top)}`;

  // Moved up part-way last time (32 kg ×12 then 36 kg 2×12): all sets at the top load.
  if (tops.length < ws.length && tops.length < p.sets) {
    const reps = clamp(Math.min(...repsOf(tops)), p.repMin, p.repMax);
    return {
      load: top,
      reps,
      sets: p.sets,
      kind: "repeat",
      levelUp: false,
      why: `You moved up to ${fmt(top ?? 0)} part-way last time → all ${p.sets} sets at ${fmt(top ?? 0)}.`,
      source: "rule",
    };
  }

  const hitTop = (s: Session) => {
    const t = atTop(working(s.sets));
    return topLoad(working(s.sets)) === top && t.length >= p.sets && t.every((x) => (x.reps ?? 0) >= p.repMax);
  };
  let streak = 0;
  while (streak < history.length && hitTop(history[streak])) streak++;

  if (streak >= params.sessions_at_top) {
    const load = plusOne(top, p);
    if (load === null) {
      return {
        load: null,
        reps: p.repMax,
        sets: p.sets,
        kind: "repeat",
        levelUp: false,
        why: `You hit ${slash(tops)} → top of the range. Try a harder variation, or add a set.`,
        source: "rule",
      };
    }
    return {
      load,
      reps: p.repMin,
      sets: p.sets,
      kind: "weight",
      levelUp: true,
      why: `You hit ${slash(tops)}${at} last time → +${fmt(tidy(load - (top ?? 0)))}, back to ${p.repMin}.`,
      source: "rule",
    };
  }

  if (streak > 0) {
    return {
      load: top,
      reps: p.repMax,
      sets: p.sets,
      kind: "repeat",
      levelUp: false,
      why: `You hit ${slash(tops)}${at} → ${params.sessions_at_top - streak} more session${
        params.sessions_at_top - streak === 1 ? "" : "s"
      } at the top before adding weight.`,
      source: "rule",
    };
  }

  const ladder = repLadder(p.repMin, p.repMax, params.rep_step);
  const lowest = Math.min(...repsOf(tops));
  const reached = ladder.filter((r) => r <= lowest).pop();
  if (reached === undefined) {
    return {
      load: top,
      reps: p.repMin,
      sets: p.sets,
      kind: "repeat",
      levelUp: false,
      why: `You did ${slash(tops)}${at} → get every set to ${p.repMin} first.`,
      source: "rule",
    };
  }
  const target = ladder[ladder.indexOf(reached) + 1] ?? p.repMax;
  return {
    load: top,
    reps: target,
    sets: p.sets,
    kind: "reps",
    levelUp: false,
    why: `You did ${slash(tops)}${at} → aim for ${target}s.`,
    source: "rule",
  };
}

function linear(history: Session[], p: Prescription, rawParams: unknown, fmt: Format): Suggestion {
  const params = linearParams.parse(rawParams ?? {});
  const inc = params.increment_kg ?? p.increment;
  const ws = working(history[0].sets);
  const top = topLoad(ws);
  const tops = atTop(ws);
  const done = tops.length >= p.sets && tops.every((s) => (s.reps ?? 0) >= p.repMin);
  if (done) {
    return {
      load: plusOne(top, p, inc),
      reps: p.repMin,
      sets: p.sets,
      kind: "weight",
      levelUp: true,
      why: `All ${p.sets} sets of ${p.repMin}+ at ${fmt(top ?? 0)} → +${fmt(inc)}.`,
      source: "rule",
    };
  }
  return {
    load: top,
    reps: p.repMin,
    sets: p.sets,
    kind: "repeat",
    levelUp: false,
    why: `You did ${slash(tops)} at ${fmt(top ?? 0)} → same weight until every set gets ${p.repMin}.`,
    source: "rule",
  };
}

function rpe(history: Session[], p: Prescription, rawParams: unknown, fmt: Format): Suggestion {
  const params = rpeParams.parse(rawParams ?? {});
  const target = p.targetRpe ?? params.target_rpe;
  const tops = atTop(working(history[0].sets));
  const top = topLoad(tops);
  const rpes = tops.map((s) => s.rpe).filter((x): x is number => x != null);
  if (!rpes.length) {
    const base = double(history, p, {}, fmt);
    return { ...base, why: `No RPE logged last time, so reps then weight: ${base.why}` };
  }
  const felt = Math.max(...rpes);
  const lowest = Math.min(...repsOf(tops));
  if (felt <= target - 1.5) {
    return {
      load: plusOne(top, p),
      reps: p.repMin,
      sets: p.sets,
      kind: "weight",
      levelUp: true,
      why: `RPE ${felt} at ${fmt(top ?? 0)}, easier than your target ${target} → +${fmt(p.increment)}.`,
      source: "rule",
    };
  }
  if (felt > target + 0.5) {
    const load = top === null ? null : tidy(Math.max(0, top - p.increment));
    return {
      load,
      reps: p.repMin,
      sets: p.sets,
      kind: "deload",
      levelUp: false,
      why: `RPE ${felt}, harder than your target ${target} → ease back to ${fmt(load ?? 0)}.`,
      source: "rule",
    };
  }
  if (felt <= target - 0.5 && lowest < p.repMax) {
    return {
      load: top,
      reps: lowest + 1,
      sets: p.sets,
      kind: "reps",
      levelUp: false,
      why: `RPE ${felt} at ${fmt(top ?? 0)} → one more rep a set.`,
      source: "rule",
    };
  }
  return {
    load: top,
    reps: clamp(lowest, p.repMin, p.repMax),
    sets: p.sets,
    kind: "repeat",
    levelUp: false,
    why: `RPE ${felt}, right on your target ${target} → same again.`,
    source: "rule",
  };
}

function percentTm(history: Session[], p: Prescription, rawParams: unknown, fmt: Format): Suggestion {
  const params = percentTmParams.parse(rawParams);
  const n = history.length;
  const weekIdx = n % params.weeks.length;
  const cycle = Math.floor(n / params.weeks.length);
  const tm = tidy(params.training_max_kg + cycle * params.tm_increment_kg);
  const week = params.weeks[weekIdx];
  const perSet = week.pct.map((pct, i) => ({
    load: roundTo(tm * pct, p.increment || 2.5),
    reps: week.reps[i] ?? week.reps[week.reps.length - 1],
  }));
  const top = perSet[perSet.length - 1];
  return {
    load: top.load,
    reps: top.reps,
    perSet,
    sets: perSet.length,
    kind: "planned",
    levelUp: weekIdx === 0 && cycle > 0,
    why: `Week ${weekIdx + 1} of ${params.weeks.length}: ${week.pct.map((x) => Math.round(x * 100)).join("/")}% of your ${fmt(tm)} training max${
      weekIdx === 0 && cycle > 0 ? ` (up ${fmt(params.tm_increment_kg)} this cycle)` : ""
    }.`,
    source: "rule",
  };
}

function addSet(history: Session[], p: Prescription, rawParams: unknown, fmt: Format): Suggestion {
  const params = addSetParams.parse(rawParams ?? {});
  const ws = working(history[0].sets);
  const top = topLoad(ws);
  const tops = atTop(ws);
  const allTop = tops.every((s) => (s.reps ?? 0) >= p.repMax);
  if (!allTop) {
    const base = double(history, { ...p, sets: Math.max(p.sets, tops.length) }, {}, fmt);
    return base;
  }
  if (tops.length < params.max_sets) {
    return {
      load: top,
      reps: p.repMin,
      sets: tops.length + 1,
      kind: "sets",
      levelUp: false,
      why: `You hit ${slash(tops)}${top === null ? "" : ` at ${fmt(top)}`} → add set ${tops.length + 1}.`,
      source: "rule",
    };
  }
  return {
    load: plusOne(top, p),
    reps: p.repMin,
    sets: p.sets,
    kind: "weight",
    levelUp: true,
    why: `${tops.length} sets at the top of the range → +${fmt(p.increment)}, back to ${p.sets} × ${p.repMin}.`,
    source: "rule",
  };
}

// -------------------------------------------------------------------- stall

/** Better = heavier, or more reps at the same top load. */
function improved(newer: Session, older: Session): boolean {
  const a = working(newer.sets);
  const b = working(older.sets);
  const ta = topLoad(a) ?? 0;
  const tb = topLoad(b) ?? 0;
  if (ta !== tb) return ta > tb;
  const sum = (s: EngineSet[]) => atTop(s).reduce((n, x) => n + (x.reps ?? 0), 0);
  return sum(a) > sum(b);
}

/** Deload when the last N sessions made no progress. Returns null when not stalled. */
export function stallCheck(history: Session[], p: Prescription, rawStall: unknown, fmt: Format): Suggestion | null {
  if (!rawStall) return null;
  const s = stallParams.parse(rawStall);
  if (history.length < s.after_sessions) return null;
  for (let i = 0; i < s.after_sessions - 1; i++) {
    if (improved(history[i], history[i + 1])) return null;
  }
  const top = topLoad(working(history[0].sets));
  if (top === null || top === 0) return null;
  const load = roundDown(top * (1 - s.deload_pct), p.increment || 0.5);
  return {
    load,
    reps: p.repMin,
    sets: p.sets,
    kind: "deload",
    levelUp: false,
    why: `No progress in your last ${s.after_sessions} sessions at ${fmt(top)} → drop to ${fmt(load)} and build back up.`,
    source: "stall",
  };
}

// ------------------------------------------------------------------- intents

/** "up to 10" → 10, "up to 4 sets" → 4 */
function noteNumber(note: string | null, sets: boolean): number | null {
  if (!note) return null;
  const re = sets ? /up to (\d+) sets?/i : /up to (\d+)(?! sets?)\b/i;
  const m = note.match(re);
  return m ? Number(m[1]) : null;
}

/** The owner's notes-to-self ("up weight", "up to 4 sets") beat the rule. */
function applyIntents(base: Suggestion, last: Session, p: Prescription, fmt: Format): Suggestion {
  const intents = new Set(last.intents);
  if (!intents.size) {
    return last.intentNote ? { ...base, why: `${base.why} (You wrote “${last.intentNote}”.)` } : base;
  }
  const ws = working(last.sets);
  const top = topLoad(ws);
  const tops = atTop(ws);
  const lowest = tops.length ? Math.min(...repsOf(tops)) : p.repMin;
  const quote = last.intentNote ?? [...intents].map((i) => i.replace("_", " ")).join(" + ");
  let s: Suggestion = { ...base, source: "intent" };
  const parts: string[] = [];

  const wantWeight = intents.has("up_weight");
  const wantReps = intents.has("up_reps");
  if (wantWeight && wantReps) {
    // "up weight or reps": whichever the rule picks, but make sure it moves.
    if (base.kind !== "weight") {
      const reps = Math.min(p.repMax, Math.max(base.reps ?? lowest, lowest + 1));
      s = { ...s, load: top, reps, kind: "reps", levelUp: false };
      parts.push(`${reps}s at ${fmt(top ?? 0)}`);
    } else {
      parts.push(`${fmt(base.load ?? 0)} × ${base.reps}`);
    }
  } else if (wantWeight) {
    const load = plusOne(top, p);
    if (load !== null) {
      s = { ...s, load, reps: p.repMin, sets: Math.max(p.sets, tops.length), kind: "weight", levelUp: true };
      parts.push(`${fmt(load)}, back to ${p.repMin}`);
    } else {
      parts.push("a harder variation");
    }
  } else if (wantReps) {
    const reps = noteNumber(last.intentNote, false) ?? Math.min(lowest + 2, Math.max(p.repMax, lowest + 1));
    s = { ...s, load: top, reps, sets: Math.max(s.sets, tops.length), kind: "reps", levelUp: false };
    parts.push(`${reps}s at ${fmt(top ?? 0)}`);
  }
  if (intents.has("add_set")) {
    const sets = noteNumber(last.intentNote, true) ?? Math.max(tops.length, p.sets) + 1;
    if (!wantWeight && !wantReps) s = { ...s, load: top, reps: clamp(lowest, p.repMin, p.repMax), levelUp: false };
    s = { ...s, sets, kind: wantWeight || wantReps ? s.kind : "sets" };
    parts.push(`${sets} sets`);
  }
  return { ...s, why: `You noted “${quote}” → ${parts.join(", ")}.` };
}

// ------------------------------------------------------------------- suggest

export function suggest(rule: Rule, history: Session[], p: Prescription, fmt: Format = defaultFormat): Suggestion {
  const sessions = history.filter((h) => working(h.sets).length > 0);
  if (!sessions.length) {
    if (rule.rule_type === "percent_tm") return percentTm([], p, rule.params, fmt);
    return start(p);
  }

  let base: Suggestion;
  switch (rule.rule_type) {
    case "double":
      base = double(sessions, p, rule.params, fmt);
      break;
    case "linear":
      base = linear(sessions, p, rule.params, fmt);
      break;
    case "rpe":
      base = rpe(sessions, p, rule.params, fmt);
      break;
    case "percent_tm":
      // A fixed program: no intent override or stall check.
      return percentTm(sessions, p, rule.params, fmt);
    case "add_set":
      base = addSet(sessions, p, rule.params, fmt);
      break;
  }

  if (base.kind === "repeat" || base.kind === "reps") {
    const stalled = stallCheck(sessions, p, rule.stall, fmt);
    if (stalled) base = stalled;
  }
  return applyIntents(base, sessions[0], p, fmt);
}

export const DEFAULT_RULE: Rule = { rule_type: "double", params: { sessions_at_top: 1, rep_step: 2 } };
