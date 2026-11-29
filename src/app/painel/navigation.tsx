"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, BarcodeIcon, HomeIcon, MegaphoneIcon, NotebookIcon, StoreIcon } from "@/components/icons";

const ITEMS = [
  { href: "/painel", label: "Início", Icon: HomeIcon },
  { href: "/painel/sacola", label: "Sacola", Icon: BagIcon },
  { href: "/painel/vender", label: "Vender", Icon: BarcodeIcon },
  { href: "/painel/caderninho", label: "Caderninho", Icon: NotebookIcon },
  { href: "/painel/divulgar", label: "Divulgar", Icon: MegaphoneIcon },
  { href: "/painel/loja", label: "Minha loja", Icon: StoreIcon },
];

const CHECKOUT_HREF = "/painel/vender";
const MOBILE_ITEMS = [ITEMS[0], ITEMS[3], ITEMS[2], ITEMS[1], { ...ITEMS[5], label: "Loja" }];

function isActive(pathname: string, href: string) {
  return href === "/painel" ? pathname === "/painel" : pathname.startsWith(href);
}

export function SidebarMenu() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu" className="flex flex-col gap-1">
      {ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-lg px-3.5 text-[15px] transition-colors ${
              active ? "bg-primary/10 font-semibold text-primary" : "font-medium text-foreground/80 hover:bg-sidebar-accent hover:text-foreground"
            }`}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomMenu() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu"
      className="fixed inset-x-0 bottom-0 z-30 flex items-end justify-around border-t bg-card px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden"
    >
      {MOBILE_ITEMS.map(({ href, label, Icon }) => {
        if (href === CHECKOUT_HREF) {
          return (
            <Link
              key={href}
              href={href}
              aria-label="Vender"
              className="-mt-6 flex size-14 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_0_5px_var(--card)]"
            >
              <Icon size={26} />
            </Link>
          );
        }
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-14 flex-col items-center gap-0.5 py-1 text-[11px] ${active ? "font-bold text-primary" : "font-semibold text-muted-foreground"}`}
          >
            <Icon size={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
