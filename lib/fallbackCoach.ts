import { LADDERS } from "./progressions.ts";
import type { CoachState } from "./coachPrompt.ts";

/** Rule-based reply used when no API key is configured. */
export function fallbackReply(message: string, s: CoachState): string {
  const m = message.toLowerCase();
  if (/(pain|hurt|injur|sprain)/.test(m)) {
    return "If something hurts, stop that movement and get it looked at by a doctor or physical therapist. Train what doesn't hurt in the meantime.";
  }
  const lowest = LADDERS.map((l) => ({ l, i: s.levels[l.id] ?? 0 }))
    .sort((a, b) => a.i / a.l.levels.length - b.i / b.l.levels.length)[0];
  const lv = lowest.l.levels[lowest.i];
  return `(Offline coach) Your weakest area right now is ${lowest.l.title}: ${lv.name}, ${lv.sets}x${lv.target} ${lv.unit}. Cue: ${lv.cue} Hit that target in two sessions and the next level unlocks.`;
}
