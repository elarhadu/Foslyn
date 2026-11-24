import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Supabase client with the secret key: bypasses row level security and can manage logins.
 * Server only — the key must never reach the browser. Use it only after requireAdmin().
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) {
    throw new Error("User management isn't configured: set SUPABASE_SECRET_KEY (Supabase → Project Settings → API Keys).");
  }
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
