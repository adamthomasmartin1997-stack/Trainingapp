# Prototype

Clickable UI prototype for the training log. Reference only: the real app is built in Next.js (see `CLAUDE.md`).

- `app.dc.html`: the "Prototype v2 · navy & orange" screen from the design canvas. It holds the screen markup and all its logic: sample data from `notes-import-sample.txt`, the progression engine and the shorthand parser, in plain JavaScript.
- It runs inside the Claude design canvas. Open it from the canvas artifact (private to the owner): https://claude.ai/artifact/BbUpU1tuaEMWWQ74YUrJhg
- `public/prototype.html` is a standalone copy that runs in any browser; the app serves it at `/prototype.html` without sign-in. It is generated: after changing `app.dc.html`, run `node prototype/build-standalone.mjs` and commit both files. `standalone-runtime.js` stands in for the canvas runtime. Nothing is saved between visits: reload to reset.

## Screens
- **Today:** week strip, next session with targets and level-ups, stats tiles, food summary, coming up.
- **Log:** one exercise at a time, last time vs target with the reason, set inputs, shorthand, intent tags, PRs, save summary.
- **History:** past sessions, with a green arrow when a lift's weight went up and an orange arrow when its reps went up.
- **Plans, Progress.**
- **Food:** goal set once (lean gain / maintain / cut) with targets worked out from weight, height, age, sex and activity, adjusted for training vs rest days; calories, protein, carbs, fat and fibre; typed shorthand (`chicken 200g, rice 250, 2 eggs`); saved meals ("usuals"); repeat a recent meal; when you log a meal you have eaten before, it offers to save it as a usual; weekly protein and fibre hit rate.
