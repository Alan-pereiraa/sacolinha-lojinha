"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { formatBRL, shortDate } from "@/lib/domain/format";
import { thumbnailUrl } from "@/lib/domain/photos";
import { ProductPhoto } from "@/components/product-photo";
import { CheckIcon } from "@/components/icons";

type Filter = "new" | "all";

export function ProductPicker({
  products,
  selectedIds,
  maxSelected,
  disabled,
  onToggle,
  onClear,
}: {
  products: Product[];
  selectedIds: string[];
  maxSelected: number;
  disabled: boolean;
  onToggle: (productId: string) => void;
  onClear: () => void;
}) {
  const newProducts = products.filter((p) => !p.broadcastAt);
  const [filter, setFilter] = useState<Filter>(newProducts.length > 0 ? "new" : "all");
  const visible = filter === "new" ? newProducts : products;
  const full = selectedIds.length >= maxSelected;

  return (
    <section className={`flex flex-col gap-4 transition-opacity ${disabled ? "opacity-45" : ""}`} inert={disabled}>
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="heading text-2xl">Peças</h2>
          <span className="text-sm text-muted-foreground">Toque para escolher o que vai para o grupo.</span>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${full ? "bg-primary text-primary-foreground" : "bg-muted text-primary"}`}>
          {selectedIds.length}/{maxSelected}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <FilterChip active={filter === "new"} onClick={() => setFilter("new")} label="Ainda não enviadas" count={newProducts.length} />
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="Todas" count={products.length} />
        {selectedIds.length > 0 && (
          <button onClick={onClear} className="ml-auto text-xs font-semibold text-muted-foreground underline underline-offset-2">
            Limpar
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">Cadastre produtos com estoque para divulgar.</p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Tudo já foi divulgado.{" "}
          <button onClick={() => setFilter("all")} className="font-bold text-primary underline underline-offset-2">
            Ver todas
          </button>
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => {
            const selected = selectedIds.includes(product.id);
            const blocked = !selected && full;
            return (
              <li key={product.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={blocked}
                  onClick={() => onToggle(product.id)}
                  className={`relative flex w-full flex-col overflow-hidden rounded-2xl bg-card text-left ring-1 transition-all active:scale-[0.98] ${
                    selected ? "ring-[3px] ring-primary" : "ring-foreground/10"
                  } ${blocked ? "opacity-40" : ""}`}
                >
                  <ProductPhoto photo={thumbnailUrl(product.photos[0])} category={product.category} alt="" className="aspect-[4/5] w-full" illustrationSize={56} />
                  <span
                    className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      product.broadcastAt ? "bg-black/55 text-white backdrop-blur-sm" : "bg-white text-primary shadow-sm"
                    }`}
                  >
                    {product.broadcastAt ? `Enviada ${shortDate(product.broadcastAt)}` : "Nova"}
                  </span>
                  <span
                    aria-hidden
                    className={`absolute top-2 right-2 grid size-7 place-items-center rounded-full border-2 transition-colors ${
                      selected ? "border-primary bg-primary text-primary-foreground" : "border-white bg-black/20 text-transparent"
                    }`}
                  >
                    <CheckIcon size={16} />
                  </span>
                  <span className="flex flex-col gap-0.5 p-2.5">
                    <span className="truncate text-sm font-semibold">{product.name}</span>
                    <span className="text-sm font-bold text-primary">{formatBRL(product.price)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function FilterChip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
        active ? "bg-ink text-white" : "bg-card text-foreground ring-1 ring-foreground/10"
      }`}
    >
      {label}
      <span className={`text-xs tabular-nums ${active ? "text-white/70" : "text-muted-foreground"}`}>{count}</span>
    </button>
  );
}
