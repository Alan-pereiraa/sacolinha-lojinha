import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  connectionState,
  createInstance,
  DEMO_GROUPS,
  DEMO_QR_CODE,
  DEMO_SCAN_DELAY_MS,
  demoSentMessages,
  listGroups,
  logout,
  requestQrCode,
  sendImage,
  sendText,
} from "./demo";
import { EvolutionError } from "./evolution";

const INSTANCE = "sacolinha-loja-da-ana";
const GROUP = DEMO_GROUPS[0].id;

async function connect() {
  await createInstance(INSTANCE);
  vi.advanceTimersByTime(DEMO_SCAN_DELAY_MS);
}

beforeEach(() => {
  delete (globalThis as { __sacolinhaDemoWhatsapp?: unknown }).__sacolinhaDemoWhatsapp;
  vi.useFakeTimers({ now: new Date("2026-12-03T12:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("connection", () => {
  it("is missing before the instance is created", async () => {
    expect(await connectionState(INSTANCE)).toBe("missing");
  });

  it("returns a QR code image and waits for the scan", async () => {
    const created = await createInstance(INSTANCE);
    expect(created.qrcode.base64).toBe(DEMO_QR_CODE);
    expect(DEMO_QR_CODE).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(await connectionState(INSTANCE)).toBe("connecting");
  });

  it("opens by itself once the scan delay has passed", async () => {
    await createInstance(INSTANCE);
    vi.advanceTimersByTime(DEMO_SCAN_DELAY_MS - 1);
    expect(await connectionState(INSTANCE)).toBe("connecting");
    vi.advanceTimersByTime(1);
    expect(await connectionState(INSTANCE)).toBe("open");
  });

  it("refuses a second instance with the same name like Evolution does", async () => {
    await createInstance(INSTANCE);
    await expect(createInstance(INSTANCE)).rejects.toMatchObject({ status: 403 });
  });

  it("closes on logout and reconnects with a new QR code", async () => {
    await connect();
    await logout(INSTANCE);
    expect(await connectionState(INSTANCE)).toBe("close");
    expect(await requestQrCode(INSTANCE)).toBe(DEMO_QR_CODE);
    expect(await connectionState(INSTANCE)).toBe("connecting");
    vi.advanceTimersByTime(DEMO_SCAN_DELAY_MS);
    expect(await connectionState(INSTANCE)).toBe("open");
  });

  it("has no QR code to show when already connected", async () => {
    await connect();
    expect(await requestQrCode(INSTANCE)).toBeNull();
  });

  it("answers 404 for an unknown instance", async () => {
    const error = await requestQrCode("other").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EvolutionError);
    expect(error).toMatchObject({ status: 404 });
  });
});

describe("groups", () => {
  it("lists the sample groups sorted by name once connected", async () => {
    await connect();
    const groups = await listGroups(INSTANCE);
    expect(groups.map((g) => g.subject)).toEqual(["Clientes da Loja da Ana", "Família", "Novidades Guarapuava"]);
    expect(groups.every((g) => g.id.endsWith("@g.us"))).toBe(true);
  });

  it("refuses to list groups before the scan", async () => {
    await createInstance(INSTANCE);
    await expect(listGroups(INSTANCE)).rejects.toBeInstanceOf(EvolutionError);
  });
});

describe("messages", () => {
  it("records texts and images in the order they were sent", async () => {
    await connect();
    await sendText(INSTANCE, GROUP, "Chegou novidade");
    await sendImage(INSTANCE, GROUP, "https://cdn.example.com/a.jpg", "Camisa M");
    expect(demoSentMessages()).toEqual([
      { instance: INSTANCE, to: GROUP, text: "Chegou novidade", imageUrl: null, sentAt: "2026-12-03T12:00:04.000Z" },
      { instance: INSTANCE, to: GROUP, text: "Camisa M", imageUrl: "https://cdn.example.com/a.jpg", sentAt: "2026-12-03T12:00:04.000Z" },
    ]);
  });

  it("does not send while disconnected", async () => {
    await connect();
    await logout(INSTANCE);
    await expect(sendText(INSTANCE, "5542999990000", "oi")).rejects.toBeInstanceOf(EvolutionError);
    expect(demoSentMessages()).toEqual([]);
  });

  it("returns a copy of the log", async () => {
    await connect();
    await sendText(INSTANCE, GROUP, "oi");
    demoSentMessages().pop();
    expect(demoSentMessages()).toHaveLength(1);
  });
});
