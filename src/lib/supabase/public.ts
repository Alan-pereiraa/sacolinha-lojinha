import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { createDemoClient } from "@/lib/demo/client";
import type { Database } from "@/lib/supabase/database.types";

let client: SupabaseClient<Database> | null = null;

export function createPublicClient(): SupabaseClient<Database> {
  if (IS_DEMO) return createDemoClient() as unknown as SupabaseClient<Database>;
  client ??= createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
