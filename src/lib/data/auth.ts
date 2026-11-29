import "server-only";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type SignUpMetadata = {
  name: string;
  whatsapp: string;
  store_name: string;
  store_slug: string;
  city: string;
  theme: string;
  segment: string;
  supplier_name: string;
  bag_received_on: string;
  bag_term_days: string;
  commission_rate: string;
};

export async function signIn(email: string, password: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error?.message ?? null };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function signUp(email: string, password: string, metadata: SignUpMetadata, emailRedirectTo: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo, data: metadata } });
  return { hasSession: Boolean(data?.session), error: error?.message ?? null };
}

export async function requestPasswordReset(email: string, redirectTo: string) {
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo });
}

export async function resendSignUpEmail(email: string, emailRedirectTo: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo } });
  return { error: error?.message ?? null };
}

export async function verifyEmailToken(type: EmailOtpType, tokenHash: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  return { error: error?.message ?? null };
}

export async function exchangeCodeForSession(code: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return { error: error?.message ?? null };
}

export async function updatePassword(password: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return { error: error?.message ?? null };
}
