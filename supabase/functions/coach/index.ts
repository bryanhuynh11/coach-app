// Supabase Edge Function: the AI coach, server side.
// - Requires a signed-in user (Supabase verifies the JWT before this runs).
// - Holds the Anthropic key (secret ANTHROPIC_API_KEY), so users don't need one.
// - Enforces a per-user daily limit and logs tokens + latency to coach_usage.
// Deploy: supabase functions deploy coach
import { createClient } from "npm:@supabase/supabase-js@2";

// Keep in sync with COACH_RULES / NOTE_RULE / PROGRAM_RULE in lib/coachPrompt.ts.
const RULES = `You are a calisthenics and MMA conditioning coach inside a training app.
Be direct, specific and encouraging. Keep replies under 150 words unless asked for a full program.
Use the athlete's data below; refer to their actual levels and numbers.
Level-ups and calorie adjustments are decided by the app's fixed rules, not by you. You can explain them and how close the athlete is.
You give general fitness and nutrition guidance only. For pain, injury or medical questions, tell them to see a doctor or physical therapist and don't diagnose.`;
const NOTE_RULE = `If you learn something durable about the athlete (schedule, equipment, injuries they mention, preferences, fight goals), end your reply with one line starting with "NOTE: " that states it in under 15 words. Otherwise don't add a NOTE line.`;
const PROGRAM_RULE = `Reply with a single JSON object only. No prose, no code fences.`;

const MODEL = Deno.env.get("COACH_MODEL") ?? "claude-sonnet-5-5";
const DAILY_LIMIT = Number(Deno.env.get("COACH_DAILY_LIMIT") ?? "40");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Msg = { role: "user" | "assistant"; content: string };

function cleanMessages(raw: unknown): Msg[] {
  if (!Array.isArray(raw)) return [];
  const msgs = raw
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) }) as Msg)
    .slice(-12);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ error: "Coach isn't configured yet (missing ANTHROPIC_API_KEY)." }, 500);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authErr } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (authErr || !user) return json({ error: "Sign in to use the coach." }, 401);

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin
    .from("coach_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) {
    return json({ error: `Daily coach limit reached (${DAILY_LIMIT} per 24 hours). Try again later.` }, 429);
  }

  let body: { mode?: string; context?: unknown; messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  const mode = body.mode === "program" ? "program" : "chat";
  const context = typeof body.context === "string" ? body.context.slice(0, 8000) : "";
  const messages = cleanMessages(body.messages);
  if (!messages.length) return json({ error: "No message" }, 400);

  const system = `${RULES}\n\n${mode === "program" ? PROGRAM_RULE : NOTE_RULE}\n\n${context}`;
  const t0 = Date.now();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: mode === "program" ? 1500 : 600, system, messages }),
  });
  const latency = Date.now() - t0;
  const data = await res.json().catch(() => ({}));

  await admin.from("coach_usage").insert({
    user_id: user.id,
    mode,
    model: MODEL,
    input_tokens: data?.usage?.input_tokens ?? null,
    output_tokens: data?.usage?.output_tokens ?? null,
    latency_ms: latency,
    ok: res.ok,
  });

  if (!res.ok) return json({ error: `Coach API error ${res.status}` }, 502);
  const text = (data.content ?? []).map((b: { text?: string }) => b.text ?? "").join("");
  return json({ text });
});
