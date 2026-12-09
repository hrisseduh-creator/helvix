"use client";

import { useRouter } from "next/navigation";
import { Calendar } from "lucide-react";

export type RekapMode = "harian" | "bulanan";

interface RekapFilterBarProps {
  mode: RekapMode;
  dateKey: string;
  monthKey: string;
}

export function RekapFilterBar({
  mode,
  dateKey,
  monthKey,
}: RekapFilterBarProps) {
  const router = useRouter();

  function navigate(nextMode: RekapMode, nextDate: string, nextMonth: string) {
    const params = new URLSearchParams();
    params.set("mode", nextMode);
    if (nextMode === "harian") {
      params.set("tanggal", nextDate);
    } else {
      params.set("bulan", nextMonth);
    }
    router.push(`/rekap?${params.toString()}`);
  }

  return (
    <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-3.5 md:flex md:items-center md:gap-3">
      <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0">
        <button
          type="button"
          onClick={() => navigate("harian", dateKey, monthKey)}
          aria-pressed={mode === "harian"}
          className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
            mode === "harian"
              ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
              : "border-slate-600 bg-[#0F172A] text-slate-300 hover:border-slate-500"
          }`}
        >
          Rekap Harian
        </button>
        <button
          type="button"
          onClick={() => navigate("bulanan", dateKey, monthKey)}
          aria-pressed={mode === "bulanan"}
          className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
            mode === "bulanan"
              ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
              : "border-slate-600 bg-[#0F172A] text-slate-300 hover:border-slate-500"
          }`}
        >
          Rekap Bulanan
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 md:mt-0 md:w-56">
        <Calendar
          className="h-4 w-4 shrink-0 text-[#10B981]"
          aria-hidden="true"
        />
        {mode === "harian" ? (
          <input
            type="date"
            aria-label="Pilih tanggal rekap harian"
            value={dateKey}
            onChange={(e) => {
              if (e.target.value) {
                navigate("harian", e.target.value, monthKey);
              }
            }}
            className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
          />
        ) : (
          <input
            type="month"
            aria-label="Pilih bulan rekap bulanan"
            value={monthKey}
            onChange={(e) => {
              if (e.target.value) {
                navigate("bulanan", dateKey, e.target.value);
              }
            }}
            className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
          />
        )}
      </div>
    </section>
  );
}
