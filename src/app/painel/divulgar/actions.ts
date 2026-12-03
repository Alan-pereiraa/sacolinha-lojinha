"use server";

import { revalidatePath } from "next/cache";
import { getMyStore, updateStore } from "@/lib/data/stores";
import { getProductsByIds, markBroadcast } from "@/lib/data/products";
import {
  MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS,
  MAX_PRODUCTS_PER_BROADCAST,
  MIN_DELAY_BETWEEN_MESSAGES_MS,
  productCaption,
} from "@/lib/domain/broadcast";
import { siteUrl } from "@/lib/site-url";
import * as whatsapp from "@/lib/whatsapp/evolution";

const DELAY_AFTER_OPENING_MESSAGE_MS = 2500;
const MAX_OPENING_MESSAGE_LENGTH = 1000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function connectWhatsappAction(): Promise<{ qrCode?: string | null; state?: whatsapp.ConnectionState; error?: string }> {
  const { store } = await getMyStore();
  try {
    let instance = store.whatsappInstance;
    if (!instance || (await whatsapp.connectionState(instance)) === "missing") {
      instance = `sacolinha-${store.slug}`;
      const created = await whatsapp.createInstance(instance).catch((e) => {
        if (e instanceof whatsapp.EvolutionError && e.status === 403) return null;
        throw e;
      });
      await updateStore(store.id, { whatsappInstance: instance });
      if (created?.qrcode?.base64) return { qrCode: created.qrcode.base64, state: "connecting" };
    }
    const state = await whatsapp.connectionState(instance);
    if (state === "open") return { state };
    return { qrCode: await whatsapp.requestQrCode(instance), state };
  } catch (e) {
    console.error("[broadcast] failed to connect", e);
    return { error: "Não consegui falar com o servidor do WhatsApp. Confira se a Evolution API está no ar." };
  }
}

export async function connectionStateAction() {
  const { store } = await getMyStore();
  if (!store.whatsappInstance) return "close" as const;
  try {
    return await whatsapp.connectionState(store.whatsappInstance);
  } catch {
    return "close" as const;
  }
}

export async function listGroupsAction() {
  const { store } = await getMyStore();
  if (!store.whatsappInstance) return { error: "Conecte o WhatsApp primeiro." };
  try {
    return { groups: await whatsapp.listGroups(store.whatsappInstance) };
  } catch {
    return { error: "Não consegui listar os grupos agora." };
  }
}

export async function chooseGroupAction(groupId: string, groupName: string) {
  const { store } = await getMyStore();
  if (!/@g\.us$/.test(groupId)) return;
  await updateStore(store.id, { whatsappGroupId: groupId, whatsappGroupName: groupName });
  revalidatePath("/painel/divulgar");
}

export async function disconnectWhatsappAction() {
  const { store } = await getMyStore();
  if (store.whatsappInstance) await whatsapp.logout(store.whatsappInstance).catch(() => null);
  await updateStore(store.id, { whatsappGroupId: null, whatsappGroupName: null });
  revalidatePath("/painel/divulgar");
}

export async function broadcastAction(productIds: string[], openingMessage: string): Promise<{ error?: string; ok?: string }> {
  const { store } = await getMyStore();
  const instance = store.whatsappInstance;
  const groupId = store.whatsappGroupId;
  if (!instance || !groupId) return { error: "Conecte o WhatsApp e escolha o grupo." };
  if (productIds.length === 0) return { error: "Escolha pelo menos um produto." };
  if (productIds.length > MAX_PRODUCTS_PER_BROADCAST) return { error: "Envie no máximo 15 produtos por vez, para não parecer spam." };

  const products = await getProductsByIds(store.id, productIds);
  const baseUrl = await siteUrl();

  let sent = 0;
  try {
    if (openingMessage.trim()) {
      await whatsapp.sendText(instance, groupId, openingMessage.trim().slice(0, MAX_OPENING_MESSAGE_LENGTH));
      await wait(DELAY_AFTER_OPENING_MESSAGE_MS);
    }
    for (const product of products) {
      const caption = productCaption(product, store.name, `${baseUrl}/${store.slug}/p/${product.id}`);
      if (product.photos[0]) await whatsapp.sendImage(instance, groupId, product.photos[0], caption);
      else await whatsapp.sendText(instance, groupId, caption);
      await markBroadcast(product.id);
      sent++;
      await wait(MIN_DELAY_BETWEEN_MESSAGES_MS + Math.random() * MAX_EXTRA_DELAY_BETWEEN_MESSAGES_MS);
    }
  } catch (e) {
    console.error("[broadcast] failed to send", e);
    revalidatePath("/painel/divulgar");
    return { error: `Enviei ${sent} de ${products.length}. O WhatsApp parou de responder; tente o resto daqui a pouco.` };
  }
  revalidatePath("/painel/divulgar");
  return { ok: `Pronto! ${sent} ${sent === 1 ? "novidade enviada" : "novidades enviadas"} para ${store.whatsappGroupName ?? "o grupo"}.` };
}
