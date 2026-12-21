// Parses one line of the owner's shorthand, e.g. "Incline press 32kg 10 9 7 up weight".
// Pure: no I/O. Used by the log screen's shorthand line and, later, the notes importer.

export type Intent = "up_weight" | "up_reps" | "add_set";

export type ParsedSet = {
  /** kg; 0 = empty sled/bar, null = bodyweight */
  load_kg: number | null;
  reps: number | null;
  duration_s: number | null;
  set_type: "working" | "drop";
};

export type Flag =
  | { kind: "no_data" } // name only, e.g. "Planks"
  | { kind: "assumed_sets"; sets: number } // "8kg x12"
  | { kind: "missing_reps"; load_kg: number } // "Deadlift 100kg"
  | { kind: "implausible_reps"; reps: number }; // "3x23"

export type ParsedLine = {
  name: string;
  sets: ParsedSet[];
  intents: Intent[];
  /** The owner's own wording of the intent, e.g. "up to 10", "up?" */
  intentNote: string | null;
  /** Other free text, e.g. "keep form", "drop set" */
  note: string | null;
  flags: Flag[];
};

export type ParseOptions = {
  /** Sets to assume when only reps are given ("x12"). */
  defaultSets?: number;
  /** Top of the exercise's usual rep range, to flag typos like 3x23. */
  repMax?: number;
};

const NUM = String.raw`\d+(?:[.,]\d+)?`;
const LOAD = new RegExp(`^(${NUM})(kg|kgs)$`, "i");
const SETS_X_REPS = /^(\d+)x(\d+)$/i;
const SETS_X_SECONDS = /^(\d+)x(\d+)(s|sec|secs)$/i;
const X_REPS = /^x(\d+)$/i;
const BARE = new RegExp(`^${NUM}$`);
const MINUTES = /^(min|mins|minute|minutes)$/i;
const SECONDS = /^(s|sec|secs|second|seconds)$/i;

const num = (s: string) => Number(s.replace(",", "."));

/** Splits "Incline press 32kg 10 9 7" into name and data at the first data-looking token. */
export function splitNameAndData(line: string): { name: string; data: string } {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  const at = tokens.findIndex((t) => /^\d/.test(t) || X_REPS.test(t) || /^\(/.test(t));
  if (at === -1) return { name: tokens.join(" "), data: "" };
  return { name: tokens.slice(0, at).join(" "), data: tokens.slice(at).join(" ") };
}

/** Pulls intents and notes out of the text, returning what is left for the numbers. */
function extractWords(data: string) {
  const intents = new Set<Intent>();
  const intentNotes: string[] = [];
  const notes: string[] = [];
  let drop = false;
  let rest = ` ${data} `;

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    rest = rest.replace(re, (...args) => {
      fn(args as unknown as RegExpMatchArray);
      return " ";
    });
  };

  // "(up to 4 sets)" / "(up to 4)": more sets next time.
  take(/\(\s*up to (\d+)(?: sets?)?\s*\)/gi, (m) => {
    intents.add("add_set");
    intentNotes.push(`up to ${m[1]} sets`);
  });
  take(/\bup to (\d+) sets?\b/gi, (m) => {
    intents.add("add_set");
    intentNotes.push(`up to ${m[1]} sets`);
  });
  take(/\bup weight or reps\b/gi, () => {
    intents.add("up_weight");
    intents.add("up_reps");
    intentNotes.push("up weight or reps");
  });
  // "up to 10": more reps next time.
  take(/\bup to (\d+)\b/gi, (m) => {
    intents.add("up_reps");
    intentNotes.push(`up to ${m[1]}`);
  });
  take(/\bup (?:the )?weights?\b/gi, () => void intents.add("up_weight"));
  take(/\bup reps\b/gi, () => void intents.add("up_reps"));
  take(/\badd (?:a |one )?sets?\b/gi, () => void intents.add("add_set"));
  // "up?" is a maybe: keep the note, don't act on it.
  take(/\bup\s*\?+/gi, () => void intentNotes.push("up?"));
  // A bare "up" in the notes meant more weight next time.
  take(/(^|\s)up(?=\s|$)/gi, () => void intents.add("up_weight"));
  take(/\bdrop ?sets?\b/gi, () => {
    drop = true;
    notes.push("drop set");
  });

  return { rest: rest.trim(), intents: [...intents], intentNotes, notes, drop };
}

export function parseData(data: string, options: ParseOptions = {}): Omit<ParsedLine, "name"> {
  const defaultSets = options.defaultSets ?? 3;
  const words = extractWords(data);
  const tokens = words.rest.split(/\s+/).filter(Boolean);
  const sets: ParsedSet[] = [];
  const flags: Flag[] = [];
  const leftover: string[] = [];
  let load: number | null = null;
  let loadUsed = true;

  const push = (n: number, reps: number | null, duration: number | null) => {
    for (let i = 0; i < n; i++) {
      sets.push({ load_kg: load, reps, duration_s: duration, set_type: "working" });
    }
    loadUsed = true;
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1] ?? "";
    let m: RegExpMatchArray | null;

    if ((m = t.match(LOAD))) {
      load = num(m[1]);
      loadUsed = false;
    } else if ((m = t.match(SETS_X_SECONDS))) {
      push(Number(m[1]), null, Number(m[2]));
    } else if ((m = t.match(SETS_X_REPS))) {
      if (MINUTES.test(next)) {
        push(Number(m[1]), null, Number(m[2]) * 60);
        i++;
      } else if (SECONDS.test(next)) {
        push(Number(m[1]), null, Number(m[2]));
        i++;
      } else {
        push(Number(m[1]), Number(m[2]), null);
      }
    } else if ((m = t.match(X_REPS))) {
      push(defaultSets, Number(m[1]), null);
      flags.push({ kind: "assumed_sets", sets: defaultSets });
    } else if (BARE.test(t)) {
      // A bare number right before "3x12" or "x12" is a load ("Hack squat 0 3x12").
      if (SETS_X_REPS.test(next) || X_REPS.test(next)) {
        load = num(t);
        loadUsed = false;
      } else {
        push(1, Number(t), null);
      }
    } else {
      leftover.push(t);
    }
  }

  if (!loadUsed && load !== null && sets.length === 0) {
    flags.push({ kind: "missing_reps", load_kg: load });
  }
  if (words.drop && sets.length) sets[sets.length - 1].set_type = "drop";

  const limit = Math.max(20, Math.round((options.repMax ?? 12) * 1.75));
  for (const reps of new Set(sets.map((s) => s.reps))) {
    if (reps !== null && reps > limit) flags.push({ kind: "implausible_reps", reps });
  }
  if (sets.length === 0 && !flags.some((f) => f.kind === "missing_reps")) {
    flags.push({ kind: "no_data" });
  }

  const noteText = [...words.notes, leftover.join(" ")].filter(Boolean).join("; ");
  return {
    sets,
    intents: words.intents,
    intentNote: words.intentNotes.length ? words.intentNotes.join("; ") : null,
    note: noteText || null,
    flags,
  };
}

export function parseLine(line: string, options: ParseOptions = {}): ParsedLine {
  const { name, data } = splitNameAndData(line);
  return { name, ...parseData(data, options) };
}
