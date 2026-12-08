// XP, rank and streak. Pure functions: rewards come only from logged sessions, never from the coach.
import { LADDERS, passesLevel, type SessionLog } from "./progressions.ts";
import { addDays } from "./weight.ts";

export const XP_PER_LEVEL = 400;
export const RANKS: [number, string][] = [[1, "Rookie"], [3, "Amateur"], [6, "Contender"], [10, "Pro"], [15, "Champion"]];

/** XP for one logged session: 20 for showing up, the work done, +25 for a clean (passing) session, and a bonus for harder levels. */
export function sessionXp(s: SessionLog): number {
  const lv = LADDERS.find((l) => l.id === s.ladderId)?.levels[s.level];
  if (!lv) return 0;
  const total = s.results.reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
  const work = lv.unit === "sec" ? Math.round(total / 3) : lv.unit === "rounds" ? total * 35 : total;
  return 20 + work + (passesLevel(lv, s.results) ? 25 : 0) + s.level * 5;
}

export const totalXp = (history: SessionLog[]) => history.reduce((a, s) => a + sessionXp(s), 0);

export function rankFor(level: number): string {
  return RANKS.filter(([min]) => level >= min).pop()?.[1] ?? "Rookie";
}

export function levelInfo(xp: number) {
  const level = 1 + Math.floor(xp / XP_PER_LEVEL);
  return { level, into: xp % XP_PER_LEVEL, rank: rankFor(level) };
}

/** Days trained in a row, ending today (or yesterday, so the streak survives until you train today). Dates are YYYY-MM-DD or ISO. */
export function streak(dates: string[], today: string): number {
  const days = new Set(dates.map((d) => d.slice(0, 10)));
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

/** XP per day for the last `weeks` weeks, oldest first, for the training-days grid. */
export function dailyXp(history: SessionLog[], today: string, weeks = 12): { date: string; xp: number }[] {
  const by: Record<string, number> = {};
  for (const s of history) by[s.date.slice(0, 10)] = (by[s.date.slice(0, 10)] ?? 0) + sessionXp(s);
  const n = weeks * 7;
  return Array.from({ length: n }, (_, i) => { const date = addDays(today, i - n + 1); return { date, xp: by[date] ?? 0 }; });
}
