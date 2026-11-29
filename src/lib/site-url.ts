import "server-only";
import { headers } from "next/headers";
import { siteUrlFromEnv } from "@/lib/config";

export async function siteUrl() {
  const configured = siteUrlFromEnv();
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}
