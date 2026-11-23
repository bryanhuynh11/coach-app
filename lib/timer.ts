// Round timer logic: given a config and elapsed seconds, where are we?

export type TimerConfig = { rounds: number; roundSec: number; restSec: number; warnSec: number };
export type TimerState = { phase: "round" | "rest" | "done"; round: number; remaining: number };

export const PRESETS: { name: string; config: TimerConfig }[] = [
  { name: "Muay Thai · 5 × 3:00, 2:00 rest", config: { rounds: 5, roundSec: 180, restSec: 120, warnSec: 10 } },
  { name: "Boxing · 3 × 3:00, 1:00 rest", config: { rounds: 3, roundSec: 180, restSec: 60, warnSec: 10 } },
  { name: "MMA · 3 × 5:00, 1:00 rest", config: { rounds: 3, roundSec: 300, restSec: 60, warnSec: 10 } },
  { name: "Bag sprints · 8 × 0:30, 0:30 rest", config: { rounds: 8, roundSec: 30, restSec: 30, warnSec: 5 } },
];

export function totalDuration(c: TimerConfig): number {
  return c.rounds * c.roundSec + Math.max(0, c.rounds - 1) * c.restSec;
}

export function timerAt(c: TimerConfig, elapsedSec: number): TimerState {
  if (elapsedSec >= totalDuration(c)) return { phase: "done", round: c.rounds, remaining: 0 };
  const cycle = c.roundSec + c.restSec;
  const i = Math.floor(elapsedSec / cycle);
  const t = elapsedSec - i * cycle;
  if (t < c.roundSec) return { phase: "round", round: i + 1, remaining: c.roundSec - t };
  return { phase: "rest", round: i + 1, remaining: cycle - t };
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Which sound to play when moving from `prev` to `next` (null = none). */
export function cueFor(
  c: TimerConfig,
  prev: TimerState | null,
  next: TimerState,
): "start" | "rest" | "done" | "warn" | null {
  if (!prev) return next.phase === "round" ? "start" : null;
  if (prev.phase !== next.phase || prev.round !== next.round) {
    return next.phase === "round" ? "start" : next.phase === "rest" ? "rest" : "done";
  }
  if (next.phase === "round" && prev.remaining > c.warnSec && next.remaining <= c.warnSec) return "warn";
  return null;
}
