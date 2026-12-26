"use client";

import { useRef, useState } from "react";
import { Button, ErrorNote } from "@/components/ui";
import { useRestoreBackup, useWorkouts } from "@/lib/data/hooks";
import { load, toBackup } from "@/lib/data/store";
import { todayISO } from "@/lib/training/logic";

/** Your data lives on this phone: save a backup file, or load one. */
export function BackupCard() {
  const workouts = useWorkouts();
  const restore = useRestoreBackup();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const saveBackup = async () => {
    const name = `training-log-${todayISO()}.json`;
    const file = new File([toBackup(load())], name, { type: "application/json" });
    // On a phone the share sheet lets you save it to Files or iCloud.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Training log backup" });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="card p-4">
      <div className="display text-2xl uppercase">Your data</div>
      <p className="mt-1 text-sm text-muted">
        Everything is saved on this phone ({workouts.data?.length ?? 0} {workouts.data?.length === 1 ? "session" : "sessions"}). Save a backup now and then, so you
        don&apos;t lose it if the app or Safari data is cleared.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={saveBackup}>Save backup</Button>
        <Button onClick={() => fileRef.current?.click()}>Load backup</Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Backup file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (!confirm("Replace everything on this phone with this backup?")) return;
          restore.mutate(await f.text(), { onSuccess: () => setMsg("Backup loaded.") });
        }}
      />
      {msg && <p className="mt-2 text-sm font-semibold text-up">{msg}</p>}
      <ErrorNote error={restore.error} />
    </section>
  );
}
