// Supabase client. Null when the build has no Supabase env vars, so the app
// still works fully offline (localStorage only).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; // public by design; RLS protects data

export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;
