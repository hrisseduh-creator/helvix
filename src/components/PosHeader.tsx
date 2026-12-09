import Link from "next/link";
import { Globe, Plus } from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LogoutButton } from "@/components/LogoutButton";
import { HELVIX_BRAND } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";

interface PosHeaderProps {
  activeOrdersCount: number;
  unpaidTotal: number;
  adminName?: string;
}

export function PosHeader({
  activeOrdersCount,
  unpaidTotal,
  adminName,
}: PosHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0F172A]/80 backdrop-blur-xl">
      {/* Mobile Header (< md): logo di tengah + tombol beranda/keluar + ringkasan 2 kolom */}
      <div className="mx-auto w-full max-w-md px-3.5 py-2.5 sm:px-4 md:hidden">
        <div className="relative flex items-center justify-between gap-2">
          <Link
            href="/?preview=landing"
            aria-label="Ke Beranda"
            className="liquid-pill inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-slate-200"
          >
            <Globe className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Web
          </Link>

          <Link
            href="/orders"
            className="flex min-h-[44px] items-center gap-2 rounded-xl px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <HelvixLogo size={32} />
            <div>
              <span className="block text-sm font-extrabold leading-tight tracking-wider text-white">
                {HELVIX_BRAND.name}
              </span>
              <span className="block text-[10px] font-medium text-[#10B981]">
                {HELVIX_BRAND.tagline}
              </span>
            </div>
          </Link>

          <LogoutButton
            redirectTo="/login?portal=admin"
            label="Keluar"
            className="px-2.5 py-1.5 text-[11px]"
          />
        </div>

        <div
          className="mt-2 grid grid-cols-2 gap-2"
          aria-label="Ringkasan hari ini"
        >
          <div className="liquid-glass flex items-center justify-between rounded-2xl px-3 py-2">
            <span className="text-[11px] font-medium text-slate-300">
              Order Aktif
            </span>
            <span className="text-sm font-bold text-white tabular-nums">
              {activeOrdersCount}
            </span>
          </div>
          <div className="liquid-glass flex items-center justify-between gap-1 rounded-2xl px-3 py-2">
            <span className="text-[11px] font-medium text-slate-300">
              Belum Bayar
            </span>
            <span className="truncate text-xs font-bold text-[#F59E0B] tabular-nums">
              {formatRupiah(unpaidTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Desktop Header (>= md) */}
      <div className="hidden w-full max-w-7xl items-center justify-between gap-4 px-6 py-3 md:flex lg:px-8">
        <div>
          <p className="text-sm font-bold text-white">
            Helvix POS &amp; Order Tracker
          </p>
          <p className="text-xs text-slate-400">
            {adminName ? `Kasir: ${adminName} • ` : ""}
            Cuci Satuan Sepatu, Tas, Topi &amp; Helm • Kota Madiun
          </p>
        </div>

        <div
          className="flex items-center gap-3"
          aria-label="Ringkasan hari ini"
        >
          <div className="liquid-glass rounded-2xl px-3.5 py-1.5">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-300">
              Order Aktif
            </p>
            <p className="text-sm font-bold text-white tabular-nums">
              {activeOrdersCount}
            </p>
          </div>
          <div className="liquid-glass rounded-2xl px-3.5 py-1.5">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-300">
              Belum Bayar
            </p>
            <p className="text-sm font-bold text-[#F59E0B] tabular-nums">
              {formatRupiah(unpaidTotal)}
            </p>
          </div>
          <Link
            href="/baru"
            className="liquid-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Order Baru
          </Link>
        </div>
      </div>
    </header>
  );
}
