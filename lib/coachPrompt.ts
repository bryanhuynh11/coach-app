import { LADDERS, type SessionLog } from "./progressions.ts";
import { sevenDayAverage, type WeightEntry } from "./weight.ts";
import { targetsFor, type Goal } from "./nutrition.ts";

export type CoachState = {
  name?: string;
  goal?: string;
  weightLb?: number;
  levels: Record<string, number>;
  history: SessionLog[];
  notes: string[];
  weights?: WeightEntry[];
  calorieAdjust?: number;
};

// Keep in sync with RULES in supabase/functions/coach/index.ts (the server owns the
// rules when signed in; this copy is used for bring-your-own-key mode).
export const COACH_RULES = `You are a calisthenics and MMA conditioning coach inside a training app.
Be direct, specific and encouraging. Keep replies under 150 words unless asked for a full program.
Use the athlete's data below; refer to their actual levels and numbers.
Level-ups and calorie adjustments are decided by the app's fixed rules, not by you. You can explain them and how close the athlete is.
You give general fitness and nutrition guidance only. For pain, injury or medical questions, tell them to see a doctor or physical therapist and don't diagnose.`;

export const NOTE_RULE = `If you learn something durable about the athlete (schedule, equipment, injuries they mention, preferences, fight goals), end your reply with one line starting with "NOTE: " that states it in under 15 words. Otherwise don't add a NOTE line.`;

export const PROGRAM_RULE = `Reply with a single JSON object only. No prose, no code fences.`;

export function today(): string {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

export function buildAthleteContext(s: CoachState, date = today()): string {
  const levels = LADDERS.map((l) => {
    const i = s.levels[l.id] ?? 0;
    const lv = l.levels[i];
    return `- ${l.title}: level ${i + 1}/${l.levels.length} — ${lv.name} (${lv.sets}x${lv.target} ${lv.unit})`;
  }).join("\n");

  const recent =
    s.history
      .slice(-8)
      .map((h) => {
        const ladder = LADDERS.find((l) => l.id === h.ladderId);
        const name = ladder?.levels[h.level]?.name ?? h.ladderId;
        return `- ${h.date.slice(0, 10)} ${name}: ${h.results.join("/")}`;
      })
      .join("\n") || "- none yet";

  const notes = s.notes.length ? s.notes.map((n) => `- ${n}`).join("\n") : "- none yet";

  const avg = sevenDayAverage(s.weights ?? [], date);
  const w = avg ?? s.weightLb;
  const goal = (s.goal as Goal) ?? "maintain";
  const t = w ? targetsFor(w, goal, s.calorieAdjust ?? 0) : null;
  const body = avg
    ? `7-day average bodyweight ${avg} lb`
    : s.weightLb
      ? `bodyweight ${s.weightLb} lb`
      : "bodyweight not set";
  const targets = t
    ? `${t.calories} kcal, ${t.proteinG} g protein${s.calorieAdjust ? ` (includes app adjustment ${s.calorieAdjust > 0 ? "+" : ""}${s.calorieAdjust} kcal)` : ""}`
    : "not set";

  return `Athlete: ${s.name || "unknown"}; goal: ${s.goal || "not set"}; ${body}; daily targets: ${targets}.

Current levels:
${levels}

Recent sessions:
${recent}

What you've learned about them:
${notes}`;
}

export function buildSystemPrompt(s: CoachState, kind: "chat" | "program" = "chat"): string {
  return `${COACH_RULES}\n\n${kind === "chat" ? NOTE_RULE : PROGRAM_RULE}\n\n${buildAthleteContext(s)}`;
}

/** Splits a model reply into the visible text and an optional saved note. */
export function extractNote(reply: string): { text: string; note?: string } {
  const lines = reply.trim().split("\n");
  const last = lines[lines.length - 1]?.trim() ?? "";
  if (last.startsWith("NOTE:")) {
    return { text: lines.slice(0, -1).join("\n").trim(), note: last.slice(5).trim() };
  }
  return { text: reply.trim() };
}
