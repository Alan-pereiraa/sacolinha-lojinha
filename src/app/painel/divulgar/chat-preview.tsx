"use client";

import type { Product } from "@/lib/types";
import { MAX_OPENING_MESSAGE_LENGTH, productCaption } from "@/lib/domain/broadcast";
import { thumbnailUrl } from "@/lib/domain/photos";
import { ProductPhoto } from "@/components/product-photo";
import { BackIcon, EditIcon } from "@/components/icons";
import { GroupAvatar } from "./connection-card";

const WALLPAPER = {
  backgroundColor: "#EFE7DD",
  backgroundImage: "radial-gradient(rgba(120, 100, 80, 0.13) 1.2px, transparent 1.2px)",
  backgroundSize: "16px 16px",
};

export function ChatPreview({
  groupName,
  storeName,
  productLink,
  products,
  openingMessage,
  onOpeningMessageChange,
}: {
  groupName: string | null;
  storeName: string;
  productLink: string;
  products: Product[];
  openingMessage: string;
  onOpeningMessageChange: (message: string) => void;
}) {
  const [first, ...rest] = products;
  const name = groupName ?? "Grupo das clientes";

  return (
    <section aria-label="Prévia no grupo" className="overflow-hidden rounded-[28px] bg-ink p-1.5 shadow-xl shadow-ink/20">
      <div className="overflow-hidden rounded-[22px]">
        <header className="flex items-center gap-2.5 bg-[#008069] px-3 py-2.5 text-white">
          <BackIcon size={18} className="opacity-80" />
          <GroupAvatar name={name} className="size-9 bg-white/20 text-white" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] leading-tight font-semibold">{name}</span>
            <span className="text-[11px] text-white/75">prévia do envio</span>
          </span>
        </header>

        <div className="flex min-h-72 flex-col gap-2 px-3 py-3 text-[14px] text-[#111B21]" style={WALLPAPER}>
          <span className="self-center rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-[#54656F] shadow-sm">HOJE</span>

          <label className="group relative flex max-w-[88%] flex-col self-end rounded-lg rounded-tr-none bg-[#D9FDD3] px-2.5 pt-1.5 pb-1 shadow-sm focus-within:ring-2 focus-within:ring-[#25D366]">
            <span className="sr-only">Mensagem de abertura (opcional)</span>
            <textarea
              value={openingMessage}
              maxLength={MAX_OPENING_MESSAGE_LENGTH}
              onChange={(e) => onOpeningMessageChange(e.target.value)}
              placeholder="Escreva uma mensagem de abertura (opcional)"
              rows={2}
              className="field-sizing-content min-h-10 w-full resize-none bg-transparent leading-snug outline-none placeholder:text-[#667781]"
            />
            <span className="flex items-center justify-end gap-1 text-[10px] text-[#667781]">
              <EditIcon size={11} /> toque para editar · agora
            </span>
          </label>

          {first ? (
            <div className="flex max-w-[88%] flex-col gap-1.5 self-end rounded-lg rounded-tr-none bg-[#D9FDD3] p-1 shadow-sm">
              <ProductPhoto photo={first.photos[0]} category={first.category} alt="" className="aspect-square w-full rounded-md" illustrationSize={80} />
              <p className="px-1.5 whitespace-pre-line">
                <Caption text={productCaption(first, storeName, productLink)} />
              </p>
              <span className="px-1.5 pb-0.5 text-right text-[10px] text-[#667781]">agora ✓✓</span>
            </div>
          ) : (
            <p className="self-center rounded-lg bg-white/85 px-3 py-2 text-center text-xs text-[#54656F] shadow-sm">Escolha as peças para ver como fica no grupo.</p>
          )}

          {rest.length > 0 && (
            <div className="flex items-center gap-2 self-end rounded-lg bg-[#D9FDD3] p-1.5 pr-3 shadow-sm">
              <span className="flex -space-x-3">
                {rest.slice(0, 3).map((product) => (
                  <ProductPhoto
                    key={product.id}
                    photo={thumbnailUrl(product.photos[0])}
                    category={product.category}
                    alt=""
                    className="size-9 rounded-md ring-2 ring-[#D9FDD3]"
                    illustrationSize={20}
                  />
                ))}
              </span>
              <span className="text-xs font-semibold">
                + {rest.length} {rest.length === 1 ? "peça" : "peças"} na sequência
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Caption({ text }: { text: string }) {
  return text.split(/(\*[^*\n]+\*)/g).map((part, index) =>
    part.startsWith("*") && part.endsWith("*") ? <strong key={index}>{part.slice(1, -1)}</strong> : <span key={index}>{part}</span>,
  );
}
