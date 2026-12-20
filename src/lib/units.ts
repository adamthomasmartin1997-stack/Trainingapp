// Weights are stored in kg and distances in metres; convert only for display.
export type WeightUnit = "kg" | "lb";
export type DistanceUnit = "km" | "mi";

const LB_PER_KG = 2.2046226218;
const M_PER_MI = 1609.344;

const trim = (n: number, dp: number) => Number(n.toFixed(dp)).toString();

export function kgTo(kg: number, unit: WeightUnit): number {
  return unit === "kg" ? kg : kg * LB_PER_KG;
}

export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value / LB_PER_KG;
}

/** 32 → "32 kg"; 32.5 → "32.5 kg"; in lb rounded to 0.5. */
export function formatWeight(kg: number, unit: WeightUnit): string {
  const v = kgTo(kg, unit);
  return `${trim(unit === "lb" ? Math.round(v * 2) / 2 : v, 2)} ${unit}`;
}

export function formatDistance(metres: number, unit: DistanceUnit): string {
  const v = unit === "km" ? metres / 1000 : metres / M_PER_MI;
  return `${trim(v, 2)} ${unit}`;
}

/** Seconds per km → "5:00 /km" (or per mile). */
export function formatPace(secondsPerKm: number, unit: DistanceUnit): string {
  const s = Math.round(unit === "km" ? secondsPerKm : secondsPerKm * (M_PER_MI / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} /${unit}`;
}
