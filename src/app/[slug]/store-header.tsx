import Link from "next/link";
import { Logo } from "@/components/logo";
import { SocialLinks } from "@/components/storefront/sections";
import { fontClassOf } from "@/lib/domain/themes";
import type { Store } from "@/lib/types";

export function StoreHeader({ store, children }: { store: Store; children?: React.ReactNode }) {
  const fontClass = fontClassOf(store.font);
  return (
    <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-5">
      <Link href={`/${store.slug}`} className="flex items-center gap-3">
        {store.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={store.logoUrl} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          <span className={`flex size-12 items-center justify-center rounded-full bg-primary text-[22px] text-white ${fontClass}`}>
            {store.name.trim()[0]?.toUpperCase()}
          </span>
        )}
        <span className="flex flex-col">
          <span className={`text-[26px] leading-none ${fontClass}`}>{store.name}</span>
          {store.city && <span className="text-xs tracking-[0.12em] text-muted-foreground uppercase">{store.city}</span>}
        </span>
      </Link>
      {children}
    </header>
  );
}

export function StoreFooter({ store }: { store: Store }) {
  return (
    <footer className="mx-auto mt-16 flex max-w-[1240px] flex-wrap justify-between gap-4 border-t border-border px-6 pt-8 pb-10 text-sm text-muted-foreground">
      <span className="flex flex-col gap-2">
        <span>{store.name}{store.city ? ` · ${store.city}` : ""}</span>
        <SocialLinks store={store} />
      </span>
      <span>
        Loja criada com <Link href="/" aria-label="Sacolinha" className="inline-flex align-middle"><Logo size={15} /></Link>
      </span>
    </footer>
  );
}
