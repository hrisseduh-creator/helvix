import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function OrderNotFound() {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-6 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-[#F59E0B]">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h1 className="text-base font-bold text-white">Order Tidak Ditemukan</h1>
        <p className="text-xs text-slate-300">
          Data order tidak tersedia atau sudah dihapus.
        </p>
      </div>
      <Link
        href="/orders"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke Papan Order
      </Link>
    </div>
  );
}
