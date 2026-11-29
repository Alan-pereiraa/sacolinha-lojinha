"use client";

import { useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { ChatIcon } from "@/components/icons";
import { whatsappLink } from "@/lib/domain/format";
import { Button } from "@/components/ui/button";

export function Gallery({ photos, category, name, photoClassName, thumbClassName }: { photos: string[]; category: string; name: string; photoClassName: string; thumbClassName: string }) {
  const [current, setCurrent] = useState(0);
  return (
    <section aria-label="Fotos" className="flex min-w-0 flex-[1_1_460px] gap-4">
      {photos.length > 1 && (
        <div className="flex flex-col gap-3">
          {photos.map((photo, i) => (
            <button
              key={photo}
              aria-label={`Foto ${i + 1}`}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
              className={`h-26 w-21 overflow-hidden border-2 ${thumbClassName} ${i === current ? "border-primary" : "border-transparent"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <ProductPhoto photo={photos[current]} category={category} alt={name} className={`aspect-[3/4] max-h-[640px] min-w-0 flex-1 ${photoClassName}`} illustrationSize={260} />
    </section>
  );
}

export function ProductOptions({
  sizes,
  whatsapp,
  name,
  price,
  path,
}: {
  sizes: { size: string; available: boolean }[];
  whatsapp: string | null;
  name: string;
  price: string;
  path: string;
}) {
  const firstAvailable = sizes.find((s) => s.available)?.size ?? null;
  const [size, setSize] = useState<string | null>(firstAvailable);
  const url = typeof window !== "undefined" ? window.location.origin + path : path;

  const buyMessage = `Oi! Quero ${name}${size ? `, tamanho ${size}` : ""} (${price}). ${url}`;
  const reserveMessage = `Oi! Pode reservar ${name}${size ? ` no tamanho ${size}` : ""} para mim? ${url}`;
  const buyLink = whatsappLink(whatsapp, buyMessage);
  const reserveLink = whatsappLink(whatsapp, reserveMessage);

  return (
    <div className="flex flex-col gap-5">
      {sizes.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="font-bold">Tamanho</span>
          <div className="flex flex-wrap gap-2.5">
            {sizes.map((option) => (
              <button
                key={option.size}
                disabled={!option.available}
                aria-pressed={option.size === size}
                onClick={() => setSize(option.size)}
                className={`h-13 min-w-16 rounded-lg border-[1.5px] px-3 font-bold ${
                  !option.available
                    ? "border-border text-muted-foreground line-through"
                    : option.size === size
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-card"
                }`}
              >
                {option.size}
              </button>
            ))}
          </div>
          {sizes.some((s) => !s.available) && <span className="text-[13px] text-muted-foreground">Riscado = esgotado</span>}
        </div>
      )}
      {buyLink && reserveLink && (
        <div className="flex flex-col gap-2.5">
          <Button asChild className="h-15 text-[17px]">
            <a href={buyLink} target="_blank" rel="noopener" suppressHydrationWarning>
              <ChatIcon /> Quero comprar! Chamar no WhatsApp
            </a>
          </Button>
          <Button asChild variant="secondary" className="h-13">
            <a href={reserveLink} target="_blank" rel="noopener" suppressHydrationWarning>
              Reservar por 24h
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
