"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, Smartphone, Sparkles, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "helvix_pwa_dismissed_until";
const DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 12; // 12 jam
const emptySubscribe = () => () => {};

function detectIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/i.test(ua);
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneMedia = window.matchMedia?.(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standaloneMedia || iosStandalone);
}

export function PwaInstallPrompt() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const isIos = useSyncExternalStore(emptySubscribe, detectIosSafari, () => false);
  const [installing, setInstalling] = useState(false);

  const isPrintPage =
    pathname.endsWith("/nota") || pathname.startsWith("/rekap/slip/");

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker optional on constrained environments
      });
    }

    if (isRunningStandalone() || isPrintPage) {
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
      try {
        localStorage.setItem(
          DISMISS_STORAGE_KEY,
          String(Date.now() + 1000 * 60 * 60 * 24 * 365)
        );
      } catch {
        // ignore storage errors
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    let dismissedUntil = 0;
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
      dismissedUntil = raw ? Number.parseInt(raw, 10) || 0 : 0;
    } catch {
      dismissedUntil = 0;
    }

    let timer: number | undefined;
    if (Date.now() >= dismissedUntil) {
      timer = window.setTimeout(() => {
        setVisible(true);
      }, 450);
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [isPrintPage]);

  function handleDismiss() {
    setVisible(false);
    try {
      localStorage.setItem(
        DISMISS_STORAGE_KEY,
        String(Date.now() + DISMISS_COOLDOWN_MS)
      );
    } catch {
      // ignore storage errors
    }
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setInstalling(false);
        if (choice.outcome === "accepted") {
          setVisible(false);
          setDeferredPrompt(null);
          return;
        }
      } catch {
        setInstalling(false);
      }
    }
    setShowGuide(true);
  }

  if (!visible || isPrintPage) {
    return null;
  }

  return (
    <div
      id="pwa-install-popup"
      role="dialog"
      aria-modal="false"
      aria-labelledby="pwa-install-title"
      className="no-print fixed inset-x-0 bottom-4 z-50 mx-auto w-[calc(100%-1.5rem)] max-w-md px-0 sm:bottom-6"
    >
      <div className="liquid-glass-prism rounded-[28px] p-4 shadow-2xl sm:p-5">
        <div className="flex items-start gap-3">
          {/* App Icon */}
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/25 bg-gradient-to-br from-emerald-400/25 via-cyan-400/20 to-violet-500/25 shadow-[0_8px_24px_rgba(16,185,129,0.28)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-192.png"
              alt="Ikon Aplikasi HELVIX"
              className="h-10 w-10 rounded-xl object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                Aplikasi HELVIX
              </span>
            </div>
            <h2
              id="pwa-install-title"
              className="mt-1 text-sm font-extrabold text-white sm:text-base"
            >
              Install Aplikasi HELVIX
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
              Pasang di layar utama HP atau Desktop untuk akses kasir, tracking
              order &amp; member lebih cepat.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup popup install aplikasi"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-slate-200 transition-colors hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {showGuide ? (
          <div className="mt-3 rounded-2xl border border-white/15 bg-[#0F172A]/75 p-3 text-xs text-slate-200 space-y-1.5">
            {isIos ? (
              <>
                <p className="inline-flex items-center gap-1.5 font-bold text-cyan-300">
                  <Share className="h-3.5 w-3.5" aria-hidden="true" />
                  Cara Install di iPhone / iPad (Safari):
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  1. Ketuk tombol <strong>Share</strong> (ikon kotak panah ke
                  atas) di menu Safari.
                  <br />
                  2. Pilih <strong>&ldquo;Add to Home Screen / Tambah ke Layar
                  Utama&rdquo;</strong>.
                </p>
              </>
            ) : (
              <>
                <p className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Cara Pasang Aplikasi di Browser:
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Klik menu browser (<strong>⋮</strong>) atau ikon{" "}
                  <strong>Install (⊕ / layar)</strong> di ujung address bar,
                  lalu pilih <strong>&ldquo;Install App / Tambahkan ke Layar
                  Utama&rdquo;</strong>.
                </p>
              </>
            )}
          </div>
        ) : null}

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="liquid-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {installing
                ? "Membuka..."
                : deferredPrompt
                  ? "Install Sekarang"
                  : isIos || showGuide
                    ? "Cara Pasang di HP"
                    : "Install App"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="liquid-pill inline-flex min-h-[44px] items-center justify-center rounded-full px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white"
          >
            Nanti Saja
          </button>
        </div>
      </div>
    </div>
  );
}
