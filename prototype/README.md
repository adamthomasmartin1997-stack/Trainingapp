# Prototype

Clickable UI prototype for the training log. Reference only: the real app is built in Next.js (see `CLAUDE.md`).

- `app.dc.html`: the "Prototype v2 · navy & orange" screen from the design canvas. It holds the screen markup and all its logic: sample data from `notes-import-sample.txt`, the progression engine and the shorthand parser, in plain JavaScript.
- It runs inside the Claude design canvas, not as a standalone page. Open it from the canvas artifact (private to the owner): https://claude.ai/artifact/BbUpU1tuaEMWWQ74YUrJhg

## Screens
- **Today:** week strip, next session with targets and level-ups, stats tiles, food summary, coming up.
- **Log:** one exercise at a time, last time vs target with the reason, set inputs, shorthand, intent tags, PRs, save summary.
- **History, Plans, Progress.**
- **Food:** daily calorie, macro and fibre targets from the goal and training day, typed shorthand, saved meals ("usuals"), weekly hit rate.
