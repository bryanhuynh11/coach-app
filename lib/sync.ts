import { supabase } from "./supabase.ts";
import { withDefaults, type AppState } from "./storage.ts";

export async function fetchRemote(userId: string): Promise<AppState | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("app_state").select("state").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ? withDefaults(data.state as AppState) : null;
}

export async function pushRemote(userId: string, state: AppState): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from("app_state")
    .upsert({ user_id: userId, state, updated_at: new Date().toISOString() });
  if (error) throw error;
}
