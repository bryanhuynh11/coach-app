// Calls the Anthropic Messages API directly from the browser with the user's own key.
// (No server on GitHub Pages. The key stays in this browser's localStorage.)
import { buildSystemPrompt, type CoachState } from "./coachPrompt.ts";

export const COACH_MODEL = "claude-sonnet-5-5";

export async function askCoach(
  apiKey: string,
  state: CoachState,
  chat: { role: "user" | "assistant"; content: string }[],
): Promise<string> {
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
      max_tokens: 600,
      system: buildSystemPrompt(state),
      messages: chat.slice(-12),
    }),
  });
  if (!res.ok) throw new Error(`Coach API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return (data.content ?? []).map((b: { text?: string }) => b.text ?? "").join("");
}
