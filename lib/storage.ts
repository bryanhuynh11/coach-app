// Local persistence. Always on: signed-in users also sync this state to Supabase (lib/sync.ts).
import type { CoachState } from "./coachPrompt.ts";
import type { WeightEntry } from "./weight.ts";
import type { WeekPlan } from "./program.ts";
import type { CheckIn } from "./checkin.ts";

const KEY = "coach-app:v1";

export type ChatMsg = { role: "user" | "assistant"; content: string };

export type AppState = CoachState & {
  chat: ChatMsg[];
  weights: WeightEntry[];
  calorieAdjust: number;
  lastAdjustDate?: string;
  trainingDays: string[];
  plan?: WeekPlan;
  planDone: Record<string, boolean>;
  checkins: CheckIn[];
  updatedAt?: string;
};

export const EMPTY: AppState = {
  levels: {},
  history: [],
  notes: [],
  chat: [],
  weights: [],
  calorieAdjust: 0,
  trainingDays: ["Mon", "Wed", "Fri"],
  planDone: {},
  checkins: [],
};

export function withDefaults(s: Partial<AppState> | null | undefined): AppState {
  return { ...EMPTY, ...(s ?? {}) };
}

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? withDefaults(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Saves locally, stamping updatedAt. Returns the stamped state. */
export function save(s: AppState): AppState {
  const stamped = { ...s, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(stamped));
  } catch {
    /* storage full or blocked; keep going in memory */
  }
  return stamped;
}

const hasData = (s: AppState) => s.history.length > 0 || s.weights.length > 0 || s.notes.length > 0 || s.chat.length > 0;

/** On sign-in: which copy wins? Remote unless local is newer, or remote doesn't exist. */
export function pickNewer(local: AppState, remote: AppState | null): "local" | "remote" {
  if (!remote) return "local";
  if (!hasData(local)) return "remote";
  if (!remote.updatedAt) return "local";
  if (!local.updatedAt) return "remote";
  return local.updatedAt > remote.updatedAt ? "local" : "remote";
}

const API_KEY = "coach-app:anthropic-key";
export const getApiKey = () => { try { return localStorage.getItem(API_KEY) ?? ""; } catch { return ""; } };
export const setApiKey = (k: string) => { try { k ? localStorage.setItem(API_KEY, k) : localStorage.removeItem(API_KEY); } catch {} };
