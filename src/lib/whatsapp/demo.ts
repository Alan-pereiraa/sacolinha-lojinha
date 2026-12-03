import { EvolutionError, type ConnectionState, type WhatsappGroup } from "./evolution";

export const DEMO_SCAN_DELAY_MS = 4000;

export const DEMO_GROUPS: WhatsappGroup[] = [
  { id: "120363000000000001@g.us", subject: "Clientes da Loja da Ana", size: 87 },
  { id: "120363000000000002@g.us", subject: "Novidades Guarapuava", size: 143 },
  { id: "120363000000000003@g.us", subject: "Família", size: 9 },
];

export type DemoSentMessage = { instance: string; to: string; text: string; imageUrl: string | null; sentAt: string };

type DemoInstance = { state: ConnectionState; qrShownAt: number | null };
type DemoWhatsapp = { instances: Map<string, DemoInstance>; sent: DemoSentMessage[] };

const holder = globalThis as unknown as { __sacolinhaDemoWhatsapp?: DemoWhatsapp };

function memory() {
  holder.__sacolinhaDemoWhatsapp ??= { instances: new Map(), sent: [] };
  return holder.__sacolinhaDemoWhatsapp;
}

const FINDER = (x: number, y: number) =>
  `<rect x="${x}" y="${y}" width="42" height="42" fill="#111"/><rect x="${x + 6}" y="${y + 6}" width="30" height="30" fill="#fff"/><rect x="${x + 12}" y="${y + 12}" width="18" height="18" fill="#111"/>`;

const DEMO_QR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/>${FINDER(10, 10)}${FINDER(148, 10)}${FINDER(10, 148)}<text x="100" y="96" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle" fill="#111">Demonstração</text><text x="100" y="118" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#555">conecta sozinho em instantes</text></svg>`;

export const DEMO_QR_CODE = `data:image/svg+xml;base64,${Buffer.from(DEMO_QR_SVG).toString("base64")}`;

function instanceOrThrow(name: string) {
  const instance = memory().instances.get(name);
  if (!instance) throw new EvolutionError(404, `The "${name}" instance does not exist`);
  return instance;
}

function showQrCode(instance: DemoInstance) {
  instance.state = "connecting";
  instance.qrShownAt = Date.now();
}

function openOrThrow(name: string) {
  if (currentState(instanceOrThrow(name)) !== "open") throw new EvolutionError(400, "Connection Closed");
}

function currentState(instance: DemoInstance) {
  if (instance.state === "connecting" && instance.qrShownAt !== null && Date.now() - instance.qrShownAt >= DEMO_SCAN_DELAY_MS) {
    instance.state = "open";
    instance.qrShownAt = null;
  }
  return instance.state;
}

export async function createInstance(name: string) {
  const { instances } = memory();
  if (instances.has(name)) throw new EvolutionError(403, `This name "${name}" is already in use.`);
  const instance: DemoInstance = { state: "close", qrShownAt: null };
  showQrCode(instance);
  instances.set(name, instance);
  return { qrcode: { base64: DEMO_QR_CODE } };
}

export async function requestQrCode(name: string) {
  const instance = instanceOrThrow(name);
  if (currentState(instance) === "open") return null;
  showQrCode(instance);
  return DEMO_QR_CODE;
}

export async function connectionState(name: string): Promise<ConnectionState> {
  const instance = memory().instances.get(name);
  return instance ? currentState(instance) : "missing";
}

export async function logout(name: string) {
  const instance = instanceOrThrow(name);
  instance.state = "close";
  instance.qrShownAt = null;
}

export async function listGroups(name: string): Promise<WhatsappGroup[]> {
  openOrThrow(name);
  return [...DEMO_GROUPS].sort((a, b) => a.subject.localeCompare(b.subject));
}

function record(instance: string, to: string, text: string, imageUrl: string | null) {
  openOrThrow(instance);
  memory().sent.push({ instance, to, text, imageUrl, sentAt: new Date().toISOString() });
  return {};
}

export async function sendImage(name: string, to: string, imageUrl: string, caption: string) {
  return record(name, to, caption, imageUrl);
}

export async function sendText(name: string, to: string, text: string) {
  return record(name, to, text, null);
}

export function demoSentMessages(): DemoSentMessage[] {
  return structuredClone(memory().sent);
}
