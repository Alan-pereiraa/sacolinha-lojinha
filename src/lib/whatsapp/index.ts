import "server-only";
import { IS_DEMO } from "@/lib/config";
import * as demo from "./demo";
import * as evolution from "./evolution";

export { EvolutionError, type ConnectionState, type WhatsappGroup } from "./evolution";

type WhatsappClient = Pick<
  typeof evolution,
  "createInstance" | "requestQrCode" | "connectionState" | "logout" | "listGroups" | "sendImage" | "sendText"
>;

const client: WhatsappClient = IS_DEMO ? demo : evolution;

export const { createInstance, requestQrCode, connectionState, logout, listGroups, sendImage, sendText } = client;

export const isWhatsappSimulated = IS_DEMO;

export const isWhatsappConfigured = IS_DEMO || evolution.isEvolutionConfigured;

export function pauseBetweenMessages(ms: number) {
  if (IS_DEMO) return Promise.resolve();
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
