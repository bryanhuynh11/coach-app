// Bodyweight log and the fixed rule that suggests calorie adjustments.
// The coach can explain a suggestion, but only this rule creates one.
import type { Goal } from "./nutrition.ts";

export type WeightEntry = { date: string; lb: number }; // date is YYYY-MM-DD

const DAY = 86_400_000;
const toMs = (d: string) => Date.parse(d + "T00:00:00Z");

export function addDays(date: string, n: number): string {
  return new Date(toMs(date) + n * DAY).toISOString().slice(0, 10);
}

/** Adds or replaces the entry for that date and keeps the list sorted. */
export function upsertEntry(entries: WeightEntry[], entry: WeightEntry): WeightEntry[] {
  return [...entries.filter((e) => e.date !== entry.date), entry].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

/** Average of weigh-ins in the `days` days ending on `end` (inclusive). Null if fewer than minCount. */
export function windowAverage(
  entries: WeightEntry[],
  end: string,
  days = 7,
  minCount = 3,
): number | null {
  const hi = toMs(end);
  const lo = hi - days * DAY;
  const xs = entries
    .filter((e) => {
      const t = toMs(e.date);
      return t > lo && t <= hi;
    })
    .map((e) => e.lb);
  if (xs.length < minCount) return null;
  return Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
}

export const sevenDayAverage = (entries: WeightEntry[], today: string) =>
  windowAverage(entries, today, 7, 1);

/** Change in the 7-day average over the last 2 weeks; null without enough weigh-ins. */
export function twoWeekChange(entries: WeightEntry[], today: string): number | null {
  const now = windowAverage(entries, today);
  const before = windowAverage(entries, addDays(today, -14));
  if (now === null || before === null) return null;
  return Math.round((now - before) * 10) / 10;
}

export const STEP = 200;
export const MAX_ADJUST = 600;

export type Suggestion = { delta: number; change: number; reason: string };

/**
 * Rule: compare this week's 7-day average with the one two weeks ago.
 * - cut: if it hasn't dropped at least 0.5 lb, suggest -200 kcal
 * - build: if it hasn't risen at least 0.25 lb, suggest +200 kcal
 * - maintain: if it moved more than 1.5 lb either way, nudge back by 200 kcal
 * At most one adjustment every 14 days, and the total stays within ±600 kcal.
 */
export function suggestAdjustment(
  entries: WeightEntry[],
  goal: Goal,
  today: string,
  currentAdjust = 0,
  lastAdjustDate?: string,
): Suggestion | null {
  if (lastAdjustDate && toMs(today) - toMs(lastAdjustDate) < 14 * DAY) return null;
  const change = twoWeekChange(entries, today);
  if (change === null) return null;
  const moved = `${change > 0 ? "+" : ""}${change} lb`;
  let delta = 0;
  let reason = "";
  if (goal === "cut" && change > -0.5) {
    delta = -STEP;
    reason = `Your 7-day average moved ${moved} in 2 weeks. A cut should be trending down, so trim ${STEP} kcal.`;
  } else if (goal === "build" && change < 0.25) {
    delta = STEP;
    reason = `Your 7-day average moved ${moved} in 2 weeks. To build, add ${STEP} kcal.`;
  } else if (goal === "maintain" && Math.abs(change) > 1.5) {
    delta = change > 0 ? -STEP : STEP;
    reason = `Your 7-day average moved ${moved} in 2 weeks, more than maintenance should. Adjust ${delta > 0 ? "+" : ""}${delta} kcal.`;
  }
  if (!delta) return null;
  const next = Math.max(-MAX_ADJUST, Math.min(MAX_ADJUST, currentAdjust + delta));
  if (next === currentAdjust) return null;
  return { delta: next - currentAdjust, change, reason };
}
