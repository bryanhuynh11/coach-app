// v0 persistence: everything lives in this browser's localStorage.
import type { CoachState } from "./coachPrompt.ts";

const KEY = "coach-app:v1";

export type AppState = CoachState & { chat: { role: "user" | "assistant"; content: string }[] };

export const EMPTY: AppState = { levels: {}, history: [], notes: [], chat: [] };

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function save(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked; keep going in memory */
  }
}

const API_KEY = "coach-app:anthropic-key";
export const getApiKey = () => { try { return localStorage.getItem(API_KEY) ?? ""; } catch { return ""; } };
export const setApiKey = (k: string) => { try { k ? localStorage.setItem(API_KEY, k) : localStorage.removeItem(API_KEY); } catch {} };
