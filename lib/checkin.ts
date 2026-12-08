// Daily recovery check-in. A fixed rule turns three 1–5 ratings into readiness and advice; the coach only explains it.
export type CheckIn = { date: string; sleep: number; soreness: number; energy: number };

const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(Number(n) || 1)));

/** 0–100. Good sleep and energy raise it; soreness lowers it. */
export function readiness(c: CheckIn): number {
  return Math.round(((clamp(c.sleep) - 1) + (5 - clamp(c.soreness)) + (clamp(c.energy) - 1)) / 12 * 100);
}

export function advice(r: number): { level: "full" | "normal" | "easy"; text: string } {
  if (r >= 70) return { level: "full", text: "Full session. Go for clean sets and test your levels." };
  if (r >= 45) return { level: "normal", text: "Normal session. Hit your sets, skip extra volume." };
  return { level: "easy", text: "Easy day: technique, mobility and light shadowboxing. Don't test levels today." };
}

/** One check-in per day (a new one replaces today's), newest last, last 60 kept. */
export function upsertCheckIn(list: CheckIn[], c: CheckIn): CheckIn[] {
  const next = { date: c.date, sleep: clamp(c.sleep), soreness: clamp(c.soreness), energy: clamp(c.energy) };
  return [...list.filter((x) => x.date !== c.date), next].sort((a, b) => a.date.localeCompare(b.date)).slice(-60);
}
