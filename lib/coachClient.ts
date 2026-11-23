// One entry point for the AI coach, three modes:
//  - server:  signed in → Supabase Edge Function "coach" holds the API key, enforces a daily limit, logs cost/latency
//  - key:     bring-your-own Anthropic key, called from the browser
//  - offline: rule-based fallback (lib/fallbackCoach.ts), handled by callers
import { supabase } from "./supabase.ts";
import { buildAthleteContext, buildSystemPrompt, type CoachState } from "./coachPrompt.ts";
import type { ChatMsg } from "./storage.ts";

export const COACH_MODEL = "claude-sonnet-5-5";
export type CoachMode = "server" | "key" | "offline";
export type CoachKind = "chat" | "program";

export function coachMode(signedIn: boolean, apiKey: string): CoachMode {
  if (supabase && signedIn) return "server";
  if (apiKey) return "key";
  return "offline";
}

export async function askCoach(
  mode: CoachMode,
  apiKey: string,
  state: CoachState,
  messages: ChatMsg[],
  kind: CoachKind = "chat",
): Promise<string> {
  if (mode === "server" && supabase) {
    const { data, error } = await supabase.functions.invoke("coach", {
      body: { mode: kind, context: buildAthleteContext(state), messages: messages.slice(-12) },
    });
    if (error) {
      let msg = error.message;
      try {
        const body = await (error as { context?: Response }).context?.json();
        if (body?.error) msg = body.error;
      } catch { /* keep the generic message */ }
      throw new Error(msg);
    }
    return (data as { text: string }).text;
  }
  if (mode === "key") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: COACH_MODEL,
        max_tokens: kind === "program" ? 1500 : 600,
        system: buildSystemPrompt(state, kind),
        messages: messages.slice(-12),
      }),
    });
    if (!res.ok) throw new Error(`Coach API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return (data.content ?? []).map((b: { text?: string }) => b.text ?? "").join("");
  }
  throw new Error("Coach is offline");
}
