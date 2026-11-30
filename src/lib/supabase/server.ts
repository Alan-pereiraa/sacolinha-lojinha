import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { CONFIG_OK, CONFIG_PROBLEMS, IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { createDemoClient } from "@/lib/demo/client";
import type { Database } from "@/lib/supabase/database.types";

export type ServerClient = ReturnType<typeof createServerClient<Database>>;

export async function createClient(): Promise<ServerClient> {
  if (IS_DEMO) return createDemoClient() as unknown as ServerClient;
  const cookieStore = await cookies();
  if (!CONFIG_OK) throw new Error(`Supabase configuration incomplete: ${CONFIG_PROBLEMS.join(" ")} See /status.`);
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {}
      },
    },
  });
}
