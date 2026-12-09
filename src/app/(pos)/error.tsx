"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function PosError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-500/40 bg-[#1E293B] p-6 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <h1 className="text-base font-bold text-white">
          Terjadi Gangguan Sementara
        </h1>
        <p className="text-xs text-slate-300">
          Maaf, data gagal dimuat. Silakan muat ulang halaman atau kembali ke
          daftar order.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Coba Lagi
        </button>
        <Link
          href="/orders"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-600 bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
        >
          Kembali ke Papan Order
        </Link>
      </div>
    </div>
  );
}
