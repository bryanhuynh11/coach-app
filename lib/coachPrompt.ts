import { LADDERS, type SessionLog } from "./progressions.ts";

export type CoachState = {
  name?: string;
  goal?: string;
  weightLb?: number;
  levels: Record<string, number>;
  history: SessionLog[];
  notes: string[];
};

export function buildSystemPrompt(s: CoachState): string {
  const levels = LADDERS.map((l) => {
    const i = s.levels[l.id] ?? 0;
    const lv = l.levels[i];
    return `- ${l.title}: level ${i + 1}/${l.levels.length} — ${lv.name} (${lv.sets}x${lv.target} ${lv.unit})`;
  }).join("\n");

  const recent = s.history
    .slice(-8)
    .map((h) => {
      const ladder = LADDERS.find((l) => l.id === h.ladderId);
      const name = ladder?.levels[h.level]?.name ?? h.ladderId;
      return `- ${h.date.slice(0, 10)} ${name}: ${h.results.join("/")}`;
    })
    .join("\n") || "- none yet";

  const notes = s.notes.length ? s.notes.map((n) => `- ${n}`).join("\n") : "- none yet";

  return `You are a calisthenics and MMA conditioning coach inside a training app.
Be direct, specific and encouraging. Keep replies under 150 words unless asked for a full program.
Use the athlete's data below; refer to their actual levels and numbers.
Level-ups are decided by the app (pass a level in 2 sessions), not by you. You can explain how close they are.
You give general fitness and nutrition guidance only. For pain, injury or medical questions, tell them to see a doctor or physical therapist and don't diagnose.

Athlete: ${s.name || "unknown"}; goal: ${s.goal || "not set"}; bodyweight: ${s.weightLb ? s.weightLb + " lb" : "not set"}

Current levels:
${levels}

Recent sessions:
${recent}

What you've learned about them:
${notes}

If you learn something durable about the athlete (schedule, equipment, injuries they mention, preferences, fight goals), end your reply with one line starting with "NOTE: " that states it in under 15 words. Otherwise don't add a NOTE line.`;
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
