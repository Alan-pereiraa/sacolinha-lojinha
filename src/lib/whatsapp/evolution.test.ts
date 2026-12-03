import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Evolution = typeof import("./evolution");

const BASE_URL = "https://evo.example.com";
const API_KEY = "secret-key";

const fetchMock = vi.fn<typeof fetch>();

function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(body === undefined ? "" : JSON.stringify(body), { status }));
}

function lastRequest() {
  const [url, init] = fetchMock.mock.lastCall ?? [];
  return {
    url: String(url),
    method: init?.method ?? "GET",
    headers: init?.headers as Record<string, string>,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
}

async function loadEvolution(env: { url?: string; key?: string } = { url: `${BASE_URL}/`, key: API_KEY }): Promise<Evolution> {
  vi.resetModules();
  vi.stubEnv("EVOLUTION_API_URL", env.url ?? "");
  vi.stubEnv("EVOLUTION_API_KEY", env.key ?? "");
  return import("./evolution");
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("configuration", () => {
  it("is configured when both the URL and the key are set", async () => {
    expect((await loadEvolution()).isEvolutionConfigured).toBe(true);
  });

  it("is not configured without the key and refuses to call the server", async () => {
    const evolution = await loadEvolution({ url: BASE_URL });
    expect(evolution.isEvolutionConfigured).toBe(false);
    await expect(evolution.sendText("store", "5542999990000", "oi")).rejects.toThrow(/not configured/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is not configured without the URL", async () => {
    expect((await loadEvolution({ key: API_KEY })).isEvolutionConfigured).toBe(false);
  });
});

describe("requests", () => {
  it("strips the trailing slash and sends the api key without caching", async () => {
    const evolution = await loadEvolution();
    respond(200, { instance: { state: "open" } });
    await evolution.connectionState("store");
    const [, init] = fetchMock.mock.lastCall ?? [];
    expect(lastRequest().url).toBe(`${BASE_URL}/instance/connectionState/store`);
    expect(lastRequest().headers).toMatchObject({
      apikey: API_KEY,
      "Content-Type": "application/json",
    });
    expect(init?.cache).toBe("no-store");
  });

  it("encodes the instance name in the path", async () => {
    const evolution = await loadEvolution();
    respond(200, {});
    await evolution.logout("loja da ana");
    expect(lastRequest()).toMatchObject({
      url: `${BASE_URL}/instance/logout/loja%20da%20ana`,
      method: "DELETE",
    });
  });

  it("creates a Baileys instance that returns a QR code", async () => {
    const evolution = await loadEvolution();
    respond(201, { qrcode: { base64: "data:image/png;base64,AAA" } });
    const created = await evolution.createInstance("sacolinha-ana");
    expect(created.qrcode?.base64).toBe("data:image/png;base64,AAA");
    expect(lastRequest()).toMatchObject({
      url: `${BASE_URL}/instance/create`,
      method: "POST",
      body: { instanceName: "sacolinha-ana", integration: "WHATSAPP-BAILEYS", qrcode: true },
    });
  });

  it("returns the QR code when connecting, or null when the server has none", async () => {
    const evolution = await loadEvolution();
    respond(200, { base64: "data:image/png;base64,BBB" });
    expect(await evolution.requestQrCode("store")).toBe("data:image/png;base64,BBB");
    respond(200, { pairingCode: "1234" });
    expect(await evolution.requestQrCode("store")).toBeNull();
    expect(lastRequest().url).toBe(`${BASE_URL}/instance/connect/store`);
  });

  it("sends a text with link preview", async () => {
    const evolution = await loadEvolution();
    respond(201, {});
    await evolution.sendText("store", "5542999990000", "Chegou novidade");
    expect(lastRequest()).toMatchObject({
      url: `${BASE_URL}/message/sendText/store`,
      method: "POST",
      body: { number: "5542999990000", text: "Chegou novidade", linkPreview: true },
    });
  });

  it("sends an image by URL with a caption", async () => {
    const evolution = await loadEvolution();
    respond(201, {});
    await evolution.sendImage("store", "123@g.us", "https://cdn.example.com/a.jpg", "Camisa M");
    expect(lastRequest()).toMatchObject({
      url: `${BASE_URL}/message/sendMedia/store`,
      method: "POST",
      body: {
        number: "123@g.us",
        mediatype: "image",
        media: "https://cdn.example.com/a.jpg",
        caption: "Camisa M",
      },
    });
  });

  it("lists groups without participants, sorted by name and without extra fields", async () => {
    const evolution = await loadEvolution();
    respond(200, [
      { id: "2@g.us", subject: "Vendas Centro", size: 80, owner: "x" },
      { id: "1@g.us", subject: "Clientes Bairro", size: 12 },
    ]);
    const groups = await evolution.listGroups("store");
    expect(lastRequest().url).toBe(`${BASE_URL}/group/fetchAllGroups/store?getParticipants=false`);
    expect(groups).toEqual([
      { id: "1@g.us", subject: "Clientes Bairro", size: 12 },
      { id: "2@g.us", subject: "Vendas Centro", size: 80 },
    ]);
  });

  it("treats an empty group list body as no groups", async () => {
    const evolution = await loadEvolution();
    respond(200);
    expect(await evolution.listGroups("store")).toEqual([]);
  });
});

describe("connection state", () => {
  it.each(["open", "connecting", "close"] as const)("returns %s from the server", async (state) => {
    const evolution = await loadEvolution();
    respond(200, { instance: { state } });
    expect(await evolution.connectionState("store")).toBe(state);
  });

  it("is close when the server omits the state", async () => {
    const evolution = await loadEvolution();
    respond(200, {});
    expect(await evolution.connectionState("store")).toBe("close");
  });

  it("is missing when the instance does not exist", async () => {
    const evolution = await loadEvolution();
    respond(404, { response: { message: ['The "store" instance does not exist'] } });
    expect(await evolution.connectionState("store")).toBe("missing");
  });

  it("rethrows other server errors", async () => {
    const evolution = await loadEvolution();
    respond(500, { message: "boom" });
    await expect(evolution.connectionState("store")).rejects.toMatchObject({ status: 500 });
  });
});

describe("errors", () => {
  it("joins the list of messages Evolution returns", async () => {
    const evolution = await loadEvolution();
    respond(403, {
      status: 403,
      error: "Forbidden",
      response: { message: ['This name "store" is already in use.'] },
    });
    const error = await evolution.createInstance("store").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(evolution.EvolutionError);
    expect(error).toMatchObject({
      status: 403,
      message: 'Evolution API 403: This name "store" is already in use.',
    });
  });

  it("uses a top-level message", async () => {
    const evolution = await loadEvolution();
    respond(401, { message: "Unauthorized" });
    await expect(evolution.sendText("store", "1", "oi")).rejects.toThrow("Evolution API 401: Unauthorized");
  });

  it("falls back to the HTTP status text when the body is empty", async () => {
    const evolution = await loadEvolution();
    fetchMock.mockResolvedValueOnce(new Response("", { status: 502, statusText: "Bad Gateway" }));
    await expect(evolution.sendText("store", "1", "oi")).rejects.toThrow("Evolution API 502: Bad Gateway");
  });
});
