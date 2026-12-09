"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, PlusCircle, Tag } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/orders",
    label: "Order",
    icon: ClipboardList,
    match: (pathname: string) => pathname.startsWith("/orders"),
  },
  {
    href: "/baru",
    label: "+ Baru",
    icon: PlusCircle,
    match: (pathname: string) => pathname.startsWith("/baru"),
  },
  {
    href: "/rekap",
    label: "Rekap",
    icon: BarChart3,
    match: (pathname: string) => pathname.startsWith("/rekap"),
  },
  {
    href: "/layanan",
    label: "Layanan",
    icon: Tag,
    match: (pathname: string) => pathname.startsWith("/layanan"),
  },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="no-print fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="liquid-glass mx-auto grid w-full max-w-md grid-cols-4 gap-1 rounded-[24px] p-1.5 shadow-2xl">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          const isNewOrder = item.href === "/baru";

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                active
                  ? "liquid-btn-primary text-slate-950 font-extrabold"
                  : isNewOrder
                    ? "text-emerald-300 hover:bg-white/10 hover:text-[#10B981]"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
