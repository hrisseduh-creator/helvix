"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Globe,
  MapPin,
  PlusCircle,
  Tag,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LogoutButton } from "@/components/LogoutButton";
import { HELVIX_BRAND } from "@/lib/constants";

const SIDEBAR_ITEMS = [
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

interface DesktopSidebarProps {
  adminName?: string;
}

export function DesktopSidebar({ adminName }: DesktopSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Navigasi desktop"
      className="no-print hidden md:fixed md:inset-y-0 md:left-0 md:z-40 md:flex md:w-64 md:flex-col border-r border-white/10 bg-[#0F172A]/85 backdrop-blur-xl"
    >
      <div className="border-b border-slate-800 px-5 py-4">
        <Link
          href="/orders"
          className="flex min-h-[44px] items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <HelvixLogo size={40} />
          <div className="min-w-0">
            <span className="block text-lg font-extrabold tracking-wider text-white">
              {HELVIX_BRAND.name}
            </span>
            <span className="block text-xs font-medium text-[#10B981]">
              {HELVIX_BRAND.tagline}
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Menu utama">
        {SIDEBAR_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          const isNewOrder = item.href === "/baru";

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                active
                  ? "liquid-btn-primary text-slate-950 font-extrabold"
                  : isNewOrder
                    ? "text-emerald-300 hover:bg-white/10 hover:text-[#10B981]"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 px-4 py-4 text-xs text-slate-400 space-y-2.5">
        {adminName ? (
          <p className="px-1 text-[11px] font-semibold text-slate-300">
            Kasir: <span className="text-white">{adminName}</span>
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/?preview=landing"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-2.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#10B981]/60 hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
          <LogoutButton redirectTo="/login?portal=admin" className="w-full" />
        </div>

        <div className="space-y-1 px-1 pt-1">
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span>{HELVIX_BRAND.address}</span>
          </div>
          <p className="pl-5 text-[11px] text-slate-500">
            WA Admin: {HELVIX_BRAND.adminWaDisplay}
          </p>
        </div>
      </div>
    </aside>
  );
}
