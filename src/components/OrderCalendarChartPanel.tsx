"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { formatBulanTahunWIB, formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";

export interface CalendarOrderMetric {
  createdDateKey: string;
  totalQty: number;
  total: number;
  paidAmount: number;
  status: string;
  needsAttention: boolean;
}

interface DaySummary {
  dateKey: string;
  dayNum: number;
  orderCount: number;
  itemCount: number;
  revenue: number;
  unpaidAmount: number;
  hasUrgent: boolean;
}

interface OrderCalendarChartPanelProps {
  orders: CalendarOrderMetric[];
  todayDateKey: string;
  selectedDateKey: string | null;
  onSelectDate: (dateKey: string | null) => void;
}

const WEEKDAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yRaw, mRaw] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(yRaw, mRaw - 1 + delta, 1));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function OrderCalendarChartPanel({
  orders,
  todayDateKey,
  selectedDateKey,
  onSelectDate,
}: OrderCalendarChartPanelProps) {
  const initialMonth = (selectedDateKey ?? todayDateKey).slice(0, 7);
  const [monthKey, setMonthKey] = useState<string>(initialMonth);
  const [panelTab, setPanelTab] = useState<"both" | "calendar" | "chart">("both");

  const [yearNum, monthNum] = monthKey.split("-").map(Number);

  const dayStatsMap = useMemo(() => {
    const map = new Map<string, DaySummary>();
    for (const order of orders) {
      const existing = map.get(order.createdDateKey);
      const unpaid = Math.max(0, order.total - order.paidAmount);
      if (existing) {
        existing.orderCount += 1;
        existing.itemCount += order.totalQty;
        existing.revenue += order.total;
        existing.unpaidAmount += unpaid;
        existing.hasUrgent = existing.hasUrgent || order.needsAttention;
      } else {
        const dayNum = Number.parseInt(order.createdDateKey.slice(8, 10), 10) || 1;
        map.set(order.createdDateKey, {
          dateKey: order.createdDateKey,
          dayNum,
          orderCount: 1,
          itemCount: order.totalQty,
          revenue: order.total,
          unpaidAmount: unpaid,
          hasUrgent: order.needsAttention,
        });
      }
    }
    return map;
  }, [orders]);

  const calendarMeta = useMemo(() => {
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    const firstWeekdayUtc = new Date(
      Date.UTC(yearNum, monthNum - 1, 1)
    ).getUTCDay();
    // Convert Sunday=0..Saturday=6 into Monday-first offset 0..6
    const leadingEmpty = (firstWeekdayUtc + 6) % 7;

    const days: DaySummary[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${monthKey}-${String(d).padStart(2, "0")}`;
      const found = dayStatsMap.get(dateKey);
      days.push(
        found ?? {
          dateKey,
          dayNum: d,
          orderCount: 0,
          itemCount: 0,
          revenue: 0,
          unpaidAmount: 0,
          hasUrgent: false,
        }
      );
    }

    const monthOrders = days.reduce((s, d) => s + d.orderCount, 0);
    const monthItems = days.reduce((s, d) => s + d.itemCount, 0);
    const monthRevenue = days.reduce((s, d) => s + d.revenue, 0);
    const maxOrdersInDay = Math.max(1, ...days.map((d) => d.orderCount));

    return {
      leadingEmpty,
      days,
      monthOrders,
      monthItems,
      monthRevenue,
      maxOrdersInDay,
    };
  }, [yearNum, monthNum, monthKey, dayStatsMap]);

  const selectedDaySummary = useMemo(() => {
    if (!selectedDateKey) return null;
    return (
      dayStatsMap.get(selectedDateKey) ?? {
        dateKey: selectedDateKey,
        dayNum: Number.parseInt(selectedDateKey.slice(8, 10), 10) || 1,
        orderCount: 0,
        itemCount: 0,
        revenue: 0,
        unpaidAmount: 0,
        hasUrgent: false,
      }
    );
  }, [selectedDateKey, dayStatsMap]);

  function handleDayClick(dateKey: string) {
    if (selectedDateKey === dateKey) {
      onSelectDate(null);
    } else {
      onSelectDate(dateKey);
    }
  }

  function handleJumpToday() {
    setMonthKey(todayDateKey.slice(0, 7));
    onSelectDate(todayDateKey);
  }

  return (
    <section
      aria-label="Kalender dan grafik aktivitas order harian"
      className="liquid-glass-prism rounded-[26px] p-3.5 sm:p-4 space-y-4"
    >
      {/* Header Kontrol Bulan & Tampilan */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-[#10B981]/15 p-2 text-[#10B981]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white">
              Kalender &amp; Grafik Order Harian
            </h2>
            <p className="text-[11px] text-slate-400">
              Klik tanggal atau batang grafik untuk memunculkan order hari
              tersebut ({calendarMeta.monthOrders} order •{" "}
              {calendarMeta.monthItems} item di{" "}
              {formatBulanTahunWIB(monthKey)})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-slate-700 bg-[#0F172A] p-0.5">
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              aria-label="Bulan sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-[#1E293B] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[116px] px-2 text-center text-xs font-bold text-white">
              {formatBulanTahunWIB(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              aria-label="Bulan berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-[#1E293B] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleJumpToday}
            className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              selectedDateKey === todayDateKey
                ? "liquid-btn-primary text-slate-950"
                : "liquid-pill text-slate-200 hover:text-white"
            }`}
          >
            Hari Ini
          </button>

          {selectedDateKey ? (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="liquid-btn-violet inline-flex min-h-[40px] items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Semua Hari
            </button>
          ) : null}
        </div>
      </div>

      {/* Mode Pilihan Mobile / Ringkas */}
      <div className="flex items-center gap-1.5 lg:hidden">
        {(
          [
            { key: "both", label: "Kalender & Grafik" },
            { key: "calendar", label: "Kalender" },
            { key: "chart", label: "Grafik" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setPanelTab(t.key)}
            className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
              panelTab === t.key
                ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                : "border-slate-700 bg-[#0F172A] text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Kalender + Grafik Harian */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Kalender Bulanan Interaktif */}
        <div
          className={`rounded-2xl border border-slate-700/80 bg-[#0F172A] p-3 lg:col-span-7 ${
            panelTab === "chart" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {WEEKDAY_HEADERS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: calendarMeta.leadingEmpty }).map((_, i) => (
              <div key={`empty-${i}`} className="h-11 rounded-lg bg-slate-900/40" />
            ))}

            {calendarMeta.days.map((day) => {
              const isSelected = selectedDateKey === day.dateKey;
              const isToday = todayDateKey === day.dateKey;
              const hasOrders = day.orderCount > 0;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  data-calendar-date={day.dateKey}
                  aria-pressed={isSelected}
                  aria-label={`${day.dateKey}: ${day.orderCount} order`}
                  onClick={() => handleDayClick(day.dateKey)}
                  className={`relative flex h-11 flex-col items-center justify-between rounded-lg border p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    isSelected
                      ? "border-[#10B981] bg-[#10B981]/25 text-white ring-1 ring-[#10B981]"
                      : hasOrders
                        ? "border-slate-700 bg-[#1E293B] text-white hover:border-[#10B981]/60"
                        : "border-slate-800/80 bg-slate-900/60 text-slate-400 hover:border-slate-700"
                  } ${isToday && !isSelected ? "ring-1 ring-[#F59E0B]/70" : ""}`}
                >
                  <span className="text-[10px] font-bold leading-none tabular-nums">
                    {day.dayNum}
                  </span>
                  {hasOrders ? (
                    <span
                      className={`rounded-full px-1.5 text-[9px] font-extrabold leading-tight tabular-nums ${
                        day.hasUrgent
                          ? "bg-rose-500/25 text-rose-300"
                          : "bg-[#10B981]/20 text-[#10B981]"
                      }`}
                    >
                      {day.orderCount}
                    </span>
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-transparent" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grafik Batang Order Per Hari */}
        <div
          className={`flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-[#0F172A] p-3 lg:col-span-5 ${
            panelTab === "calendar" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <BarChart3
                className="h-4 w-4 text-[#10B981]"
                aria-hidden="true"
              />
              Grafik Order per Hari
            </span>
            <span className="text-[10px] text-slate-400">
              Puncak: {calendarMeta.maxOrdersInDay} order/hari
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex h-40 min-w-[300px] items-end gap-[3px] border-b border-slate-700/80 pt-4">
              {calendarMeta.days.map((day) => {
                const isSelected = selectedDateKey === day.dateKey;
                const heightPercent =
                  day.orderCount > 0
                    ? Math.max(
                        18,
                        Math.round(
                          (day.orderCount / calendarMeta.maxOrdersInDay) * 100
                        )
                      )
                    : 6;

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    data-chart-date={day.dateKey}
                    title={`${day.dateKey}: ${day.orderCount} order (${day.itemCount} item • ${formatRupiah(day.revenue)})`}
                    aria-label={`Grafik ${day.dateKey}: ${day.orderCount} order`}
                    aria-pressed={isSelected}
                    onClick={() => handleDayClick(day.dateKey)}
                    className="group flex h-full flex-1 min-w-[8px] flex-col items-center justify-end focus:outline-none"
                  >
                    {day.orderCount > 0 ? (
                      <span className="mb-0.5 text-[8px] font-bold text-slate-300 tabular-nums">
                        {day.orderCount}
                      </span>
                    ) : null}
                    <span
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-t-sm transition-all ${
                        isSelected
                          ? "bg-[#10B981] ring-2 ring-emerald-300"
                          : day.orderCount === 0
                            ? "bg-slate-800 group-hover:bg-slate-700"
                            : day.hasUrgent
                              ? "bg-rose-400/90 group-hover:bg-rose-300"
                              : "bg-[#10B981]/65 group-hover:bg-[#10B981]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex min-w-[300px] justify-between text-[9px] font-mono text-slate-500">
              <span>1</span>
              <span>10</span>
              <span>20</span>
              <span>{calendarMeta.days.length}</span>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-sm bg-[#10B981]" />
              Ada order
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-sm bg-rose-400" />
              Prioritas 2–3 hari
            </span>
            <span>Omzet bulan: {formatRupiah(calendarMeta.monthRevenue)}</span>
          </div>
        </div>
      </div>

      {/* Ringkasan Data Hari Terpilih */}
      {selectedDaySummary ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#10B981]/45 bg-[#10B981]/10 px-3.5 py-2.5 text-xs">
          <div>
            <p className="font-bold text-white">
              Menampilkan Data Tanggal{" "}
              <span className="text-[#10B981]">
                {formatTanggalWIB(`${selectedDaySummary.dateKey}T12:00:00+07:00`, {
                  includeDay: true,
                  includeTime: false,
                })}
              </span>
            </p>
            <p className="text-[11px] text-slate-300">
              {selectedDaySummary.orderCount} order masuk •{" "}
              {selectedDaySummary.itemCount} item • Total transaksi{" "}
              {formatRupiah(selectedDaySummary.revenue)}
              {selectedDaySummary.unpaidAmount > 0
                ? ` • Belum lunas ${formatRupiah(selectedDaySummary.unpaidAmount)}`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="min-h-[36px] rounded-lg border border-slate-600 bg-[#0F172A] px-3 py-1 text-[11px] font-bold text-slate-200 hover:border-[#10B981] hover:text-white"
          >
            Tampilkan Semua Hari
          </button>
        </div>
      ) : null}
    </section>
  );
}
