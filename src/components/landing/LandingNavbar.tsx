"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Search, Sparkles, User, X } from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { HELVIX_BRAND } from "@/lib/constants";

const NAV_LINKS = [
  { href: "#cek-status", label: "Cek Status" },
  { href: "#promo", label: "Promo" },
  { href: "#tentang", label: "Tentang" },
  { href: "#layanan", label: "Harga Cuci" },
  { href: "#lokasi", label: "Lokasi" },
] as const;

interface LandingNavbarProps {
  sessionRole: "admin" | "karyawan" | "member" | null;
  sessionName: string | null;
}

export function LandingNavbar({
  sessionRole,
  sessionName,
}: LandingNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="sticky top-0 z-50">
      <div className="border-b border-slate-800 bg-[#090E1A] px-3 py-2 text-center text-[11px] font-medium tracking-wide text-slate-300">
        <span className="uppercase">
          CUCI SATUAN SEPATU, TAS, TOPI &amp; HELM MADIUN •{" "}
        </span>
        <Link
          href="/register"
          className="font-bold uppercase text-[#F59E0B] underline decoration-[#F59E0B]/60 underline-offset-4 hover:text-amber-300"
        >
          DAFTAR MEMBER DAPAT 500 POIN
        </Link>
      </div>

      <header className="border-b border-white/10 bg-[#0F172A]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#beranda"
            className="flex min-h-[44px] items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <HelvixLogo size={38} />
            <div>
              <span className="block text-base font-extrabold tracking-wider text-white">
                {HELVIX_BRAND.name}
              </span>
              <span className="block text-[11px] font-medium text-[#10B981]">
                {HELVIX_BRAND.tagline}
              </span>
            </div>
          </a>

          <nav
            aria-label="Navigasi landing page"
            className="hidden items-center gap-5 lg:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-300 transition-colors hover:text-[#10B981]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#cek-status"
              className="hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#10B981]/60 xl:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              Cek Status
            </a>

            <Link
              href={
                sessionRole === "admin"
                  ? "/orders"
                  : sessionRole === "karyawan"
                    ? "/karyawan"
                    : sessionRole === "member"
                      ? "/member"
                      : "/login"
              }
              className="liquid-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold text-slate-950 sm:text-sm"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>
                {sessionRole && sessionName ? "Dashboard" : "Login"}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] text-slate-200 hover:text-white lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-slate-800 bg-[#0F172A] px-4 py-3 lg:hidden space-y-2">
            <nav aria-label="Menu mobile" className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-800 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-200"
                >
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#10B981]/50 bg-[#10B981]/10 px-3 py-2 text-xs font-bold text-[#10B981]"
              >
                Daftar Akun
              </Link>
              <Link
                href={
                  sessionRole === "admin"
                    ? "/orders"
                    : sessionRole === "karyawan"
                      ? "/karyawan"
                      : sessionRole === "member"
                        ? "/member"
                        : "/login"
                }
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-2 text-xs font-bold text-slate-200"
              >
                {sessionRole ? "Dashboard" : "Login"}
              </Link>
            </div>
          </div>
        ) : null}
      </header>
    </div>
  );
}
