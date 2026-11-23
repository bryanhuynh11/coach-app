// Weekly program: the coach proposes the structure as JSON, the app validates it
// and fills every skill-ladder item from the athlete's current level, so the AI
// can never skip or invent a progression. Falls back to a fixed plan.
import { LADDERS } from "./progressions.ts";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const UNITS = ["reps", "sec", "min", "rounds"];
export const MAX_EXTRAS_PER_DAY = 2;

export type PlanItem = {
  ladderId?: string;
  exercise: string;
  sets: number;
  target: number;
  unit: string;
  notes?: string;
};
export type PlanDay = { day: string; focus: string; items: PlanItem[] };
export type WeekPlan = { createdAt: string; source: "coach" | "default"; days: PlanDay[] };

export function sortDays(days: string[]): string[] {
  return WEEKDAYS.filter((d) => days.includes(d));
}

export function ladderItem(
  id: string,
  levels: Record<string, number>,
  notes?: string,
): PlanItem | null {
  const ladder = LADDERS.find((l) => l.id === id);
  if (!ladder) return null;
  const lv = ladder.levels[levels[id] ?? 0] ?? ladder.levels[0];
  return { ladderId: id, exercise: lv.name, sets: lv.sets, target: lv.target, unit: lv.unit, notes: notes || lv.cue };
}

const SPLITS = [
  { focus: "Upper body + core", ids: ["push", "pull", "core"] },
  { focus: "Legs + fight conditioning", ids: ["legs", "conditioning", "core"] },
];

/** Deterministic plan: alternate upper-body and legs/conditioning days. */
export function defaultProgram(
  levels: Record<string, number>,
  days: string[],
  now = new Date().toISOString(),
): WeekPlan {
  return {
    createdAt: now,
    source: "default",
    days: sortDays(days).map((day, i) => {
      const s = SPLITS[i % SPLITS.length];
      return { day, focus: s.focus, items: s.ids.map((id) => ladderItem(id, levels)!) };
    }),
  };
}

export function programRequest(days: string[]): string {
  const d = sortDays(days);
  return `Build my training week. Training days: ${d.join(", ")}.
Reply with ONLY a JSON object, no other text, in this shape:
{"days":[{"day":"${d[0] ?? "Mon"}","focus":"short label","items":[{"ladderId":"push","notes":"short cue"},{"exercise":"Jump rope warm-up","sets":1,"target":5,"unit":"min","notes":""}]}]}
Rules:
- One entry per training day, using exactly these day labels: ${d.join(", ")}.
- For skill-ladder work, use "ladderId" (one of: ${LADDERS.map((l) => l.id).join(", ")}). The app fills in my current exercise, sets and target, so don't write them.
- Train every ladder at least once across the week. Avoid push or pull on back-to-back days when possible.
- You may add up to ${MAX_EXTRAS_PER_DAY} extra items per day (warm-up, mobility, technique) with exercise, sets, target and unit (reps, sec, min or rounds).
- Keep each notes field under 12 words. Use my notes and recent sessions to choose the order and emphasis.`;
}

function clampInt(v: unknown, lo: number, hi: number): number | null {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !Number.isFinite(n)) return null;
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

/** Validates a coach reply. Returns null if nothing usable came back. */
export function parseProgram(
  raw: string,
  levels: Record<string, number>,
  days: string[],
  now = new Date().toISOString(),
): WeekPlan | null {
  const a = raw.indexOf("{");
  const b = raw.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw.slice(a, b + 1));
  } catch {
    return null;
  }
  const rawDays = (obj as { days?: unknown })?.days;
  if (!Array.isArray(rawDays)) return null;

  const allowed = new Set(days);
  const seen = new Set<string>();
  const out: PlanDay[] = [];
  for (const dRaw of rawDays) {
    if (!dRaw || typeof dRaw !== "object") continue;
    const d = dRaw as Record<string, unknown>;
    const day = String(d.day ?? "");
    if (!allowed.has(day) || seen.has(day)) continue;
    const items: PlanItem[] = [];
    let extras = 0;
    for (const itRaw of Array.isArray(d.items) ? d.items : []) {
      if (!itRaw || typeof itRaw !== "object") continue;
      const it = itRaw as Record<string, unknown>;
      const notes = typeof it.notes === "string" ? it.notes.trim().slice(0, 100) : undefined;
      if (typeof it.ladderId === "string") {
        const li = ladderItem(it.ladderId, levels, notes);
        if (li) items.push(li);
        continue;
      }
      if (extras >= MAX_EXTRAS_PER_DAY) continue;
      const exercise = typeof it.exercise === "string" ? it.exercise.trim().slice(0, 60) : "";
      const sets = clampInt(it.sets, 1, 6);
      const target = clampInt(it.target, 1, 600);
      const unit = typeof it.unit === "string" && UNITS.includes(it.unit) ? it.unit : "reps";
      if (!exercise || sets === null || target === null) continue;
      items.push({ exercise, sets, target, unit, notes: notes || undefined });
      extras++;
    }
    if (items.length) {
      out.push({ day, focus: String(d.focus ?? "Training").slice(0, 40), items });
      seen.add(day);
    }
  }
  if (!out.length) return null;
  out.sort((x, y) => WEEKDAYS.indexOf(x.day) - WEEKDAYS.indexOf(y.day));
  return { createdAt: now, source: "coach", days: out };
}
