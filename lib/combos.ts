// Combo calls for the round timer. Standard number system: 1 jab, 2 cross, 3 lead hook, 4 rear hook, 5 lead uppercut, 6 rear uppercut.
export const COMBO_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const MOVES: string[][] = [
  ["1", "2", "3", "4"],
  ["5", "6", "slip", "roll", "lead kick"],
  ["rear kick", "teep", "sprawl", "level change", "check"],
];
const NAMES: Record<string, string> = { "1": "jab", "2": "cross", "3": "lead hook", "4": "rear hook", "5": "lead uppercut", "6": "rear uppercut" };

/** Seconds between calls at each level. */
export const comboEvery = (level: number) => [8, 6, 5][Math.min(2, Math.max(0, level))];

/** A combo for this level: starts with a jab or cross, no move twice in a row. Beginner 2–3 moves, Intermediate 2–4, Advanced 2–5. */
export function makeCombo(level: number, rand: () => number = Math.random): string[] {
  const lv = Math.min(2, Math.max(0, level));
  const pool = MOVES.slice(0, lv + 1).flat();
  const len = 2 + Math.floor(rand() * (lv + 2));
  const c = [rand() < 0.5 ? "1" : "2"];
  for (let guard = 0; c.length < len && guard < 50; guard++) {
    const m = pool[Math.floor(rand() * pool.length)];
    if (m !== c[c.length - 1]) c.push(m);
  }
  return c;
}

export const spoken = (c: string[]) => c.map((m) => NAMES[m] ?? m).join(", ");
