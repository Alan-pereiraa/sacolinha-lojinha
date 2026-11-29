import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { createDemoClient } from "@/lib/demo/client";

let client: SupabaseClient | null = null;

export function createPublicClient(): SupabaseClient {
  if (IS_DEMO) return createDemoClient() as unknown as SupabaseClient;
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
