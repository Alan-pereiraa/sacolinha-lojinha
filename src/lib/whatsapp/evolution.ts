import "server-only";

const BASE_URL = process.env.EVOLUTION_API_URL?.replace(/\/$/, "");
const API_KEY = process.env.EVOLUTION_API_KEY;

export const isEvolutionConfigured = Boolean(BASE_URL && API_KEY);

export class EvolutionError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(`Evolution API ${status}: ${message}`);
    this.name = "EvolutionError";
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!BASE_URL || !API_KEY) throw new Error("Evolution API not configured (EVOLUTION_API_URL / EVOLUTION_API_KEY).");
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", apikey: API_KEY, ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const raw = await response.text();
  const body = raw ? JSON.parse(raw) : null;
  if (!response.ok) {
    const message = body?.response?.message ?? body?.message ?? response.statusText;
    throw new EvolutionError(response.status, Array.isArray(message) ? message.join(", ") : String(message));
  }
  return body as T;
}

export type ConnectionState = "open" | "connecting" | "close" | "missing";

export async function createInstance(name: string) {
  return call<{ qrcode?: { base64?: string } }>("/instance/create", {
    method: "POST",
    body: JSON.stringify({ instanceName: name, integration: "WHATSAPP-BAILEYS", qrcode: true }),
  });
}

export async function requestQrCode(name: string) {
  const response = await call<{ base64?: string; pairingCode?: string }>(`/instance/connect/${encodeURIComponent(name)}`);
  return response.base64 ?? null;
}

export async function connectionState(name: string): Promise<ConnectionState> {
  try {
    const response = await call<{ instance?: { state?: ConnectionState } }>(`/instance/connectionState/${encodeURIComponent(name)}`);
    return response.instance?.state ?? "close";
  } catch (e) {
    if (e instanceof EvolutionError && e.status === 404) return "missing";
    throw e;
  }
}

export async function logout(name: string) {
  await call(`/instance/logout/${encodeURIComponent(name)}`, { method: "DELETE" });
}

export type WhatsappGroup = { id: string; subject: string; size?: number };

export async function listGroups(name: string): Promise<WhatsappGroup[]> {
  const groups = await call<WhatsappGroup[]>(`/group/fetchAllGroups/${encodeURIComponent(name)}?getParticipants=false`);
  return (groups ?? []).map((g) => ({ id: g.id, subject: g.subject, size: g.size })).sort((a, b) => a.subject.localeCompare(b.subject));
}

export async function sendImage(name: string, to: string, imageUrl: string, caption: string) {
  return call(`/message/sendMedia/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify({ number: to, mediatype: "image", mimetype: "image/jpeg", media: imageUrl, caption, fileName: "novidade.jpg" }),
  });
}

export async function sendText(name: string, to: string, text: string) {
  return call(`/message/sendText/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify({ number: to, text, linkPreview: true }),
  });
}
