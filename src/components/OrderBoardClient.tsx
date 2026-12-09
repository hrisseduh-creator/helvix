"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  PackageOpen,
  Plus,
  Search,
} from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import { OrderCalendarChartPanel } from "@/components/OrderCalendarChartPanel";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type { WorkPriorityInfo } from "@/lib/orders";

export interface BoardOrderCardDto {
  id: string;
  invoiceNo: string;
  customerName: string;
  rackCode: string | null;
  orderType: string;
  pickupArea: string | null;
  pickupAddress: string | null;
  mapsUrl: string | null;
  total: number;
  paidAmount: number;
  paymentStatus: string;
  status: string;
  createdAtIso: string;
  createdDateKey: string;
  estDoneAtIso: string | null;
  itemsSummary: string;
  totalQty: number;
  assignedEmployeeName: string | null;
  isStaleReady: boolean;
  daysReady: number;
  reminderWaUrl: string;
  workPriority: WorkPriorityInfo;
}

interface OrderBoardClientProps {
  orders: BoardOrderCardDto[];
  todayDateKey: string;
  yesterdayDateKey: string;
}

type FilterTab = "semua" | OrderStatus;

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: "semua", label: "Semua" },
  ...ORDER_STATUSES.map((status) => ({
    key: status,
    label: ORDER_STATUS_META[status].label,
  })),
];

function formatDaySectionLabel(
  dateKey: string,
  sampleIso: string,
  todayKey: string,
  yesterdayKey: string
): string {
  const formatted = formatTanggalWIB(sampleIso, {
    includeDay: true,
    includeTime: false,
  });
  if (dateKey === todayKey) {
    return `Hari Ini • ${formatted}`;
  }
  if (dateKey === yesterdayKey) {
    return `Kemarin • ${formatted}`;
  }
  return formatted;
}

export function OrderBoardClient({
  orders,
  todayDateKey,
  yesterdayDateKey,
}: OrderBoardClientProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const urgentWorkOrders = useMemo(
    () =>
      orders
        .filter((order) => order.workPriority.needsAttention)
        .sort((a, b) => {
          if (a.workPriority.level !== b.workPriority.level) {
            return a.workPriority.level === "overdue" ? -1 : 1;
          }
          return (
            new Date(a.createdAtIso).getTime() -
            new Date(b.createdAtIso).getTime()
          );
        }),
    [orders]
  );

  const staleOrders = useMemo(
    () => orders.filter((order) => order.isStaleReady),
    [orders]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      semua: 0,
      diterima: 0,
      dicuci: 0,
      finishing: 0,
      siap_diambil: 0,
      diambil: 0,
    };
    for (const order of orders) {
      if (selectedDateKey && order.createdDateKey !== selectedDateKey) {
        continue;
      }
      counts.semua += 1;
      if (order.status in counts) {
        counts[order.status as OrderStatus] += 1;
      }
    }
    return counts;
  }, [orders, selectedDateKey]);

  const calendarOrderMetrics = useMemo(
    () =>
      orders.map((order) => ({
        createdDateKey: order.createdDateKey,
        totalQty: order.totalQty,
        total: order.total,
        paidAmount: order.paidAmount,
        status: order.status,
        needsAttention: order.workPriority.needsAttention,
      })),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (selectedDateKey && order.createdDateKey !== selectedDateKey) {
        return false;
      }
      if (activeTab !== "semua" && order.status !== activeTab) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        order.customerName.toLowerCase().includes(q) ||
        order.invoiceNo.toLowerCase().includes(q) ||
        (order.rackCode?.toLowerCase().includes(q) ?? false) ||
        (order.pickupAddress?.toLowerCase().includes(q) ?? false) ||
        order.itemsSummary.toLowerCase().includes(q)
      );
    });
  }, [orders, activeTab, searchQuery, selectedDateKey]);

  const groupedByDay = useMemo(() => {
    const groups = new Map<string, BoardOrderCardDto[]>();
    for (const order of filteredOrders) {
      const existing = groups.get(order.createdDateKey);
      if (existing) {
        existing.push(order);
      } else {
        groups.set(order.createdDateKey, [order]);
      }
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredOrders]);

  return (
    <div className="space-y-4">
      {/* Notifikasi Prioritas Pengerjaan (Target 2-3 Hari) */}
      {urgentWorkOrders.length > 0 ? (
        <section
          aria-label="Notifikasi sepatu dan order harus segera dikerjakan"
          className="rounded-2xl border border-rose-500/45 bg-rose-500/10 p-3.5 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <BellRing
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-rose-200">
                Notifikasi Pengerjaan (Target 2–3 Hari):{" "}
                {urgentWorkOrders.length} Order Harus Segera Dikerjakan
              </h2>
              <p className="text-xs text-rose-100/80">
                Sepatu / barang berikut sudah masuk hari ke-2–3 proses atau
                mendekati/melewati batas estimasi selesai.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {urgentWorkOrders.map((order) => {
              const statusMeta =
                ORDER_STATUS_META[order.status as OrderStatus] ??
                ORDER_STATUS_META.diterima;
              const isOverdue = order.workPriority.level === "overdue";

              return (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-[#0F172A]/90 p-2.5"
                >
                  <Link
                    href={`/orders/${order.id}`}
                    className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-white">
                        #{order.invoiceNo}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          isOverdue
                            ? "bg-rose-500/25 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {order.workPriority.badgeText}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-semibold text-slate-200">
                      {order.customerName} • {order.itemsSummary}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Status saat ini: {statusMeta.label}
                    </p>
                  </Link>

                  <Link
                    href={`/orders/${order.id}`}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
                  >
                    Kerjakan
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Banner Alert Barang Mengendap (> 3 hari siap diambil/diantar) */}
      {staleOrders.length > 0 ? (
        <section
          aria-label="Peringatan barang siap diambil lebih dari 3 hari"
          className="rounded-2xl border border-[#F59E0B]/50 bg-[#F59E0B]/15 p-3.5 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-amber-200">
                {staleOrders.length} Order Siap Diambil / Siap Diantar &gt; 3 Hari
              </h2>
              <p className="text-xs text-amber-100/85">
                Segera ingatkan pelanggan agar tidak menumpuk di rak.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {staleOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#0F172A]/80 p-2.5"
              >
                <Link
                  href={`/orders/${order.id}`}
                  className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <p className="truncate text-sm font-bold text-white">
                    {order.customerName}
                  </p>
                  <p className="text-xs text-amber-200">
                    #{order.invoiceNo} • {order.daysReady} hari di rak
                    {order.rackCode ? ` (${order.rackCode})` : ""}
                  </p>
                </Link>

                <a
                  href={order.reminderWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Ingatkan via WA
                </a>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Header Papan + Pencarian */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-bold text-white md:text-xl">
              Papan Order (Kalender &amp; Grafik)
            </h1>
            <Link
              href="/baru"
              className="liquid-btn-primary inline-flex min-h-[44px] items-center gap-1 rounded-full px-4 py-2 text-xs font-extrabold text-slate-950 md:hidden"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Order Baru
            </Link>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari order berdasarkan nama, nomor nota, alamat, atau rak"
              placeholder="Cari nama, nota, rak..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Kalender & Grafik Interaktif */}
        <OrderCalendarChartPanel
          orders={calendarOrderMetrics}
          todayDateKey={todayDateKey}
          selectedDateKey={selectedDateKey}
          onSelectDate={setSelectedDateKey}
        />
      </div>

      {/* Tab Filter Status */}
      <div
        role="tablist"
        aria-label="Filter status order"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                isActive
                  ? "liquid-btn-primary text-slate-950 font-extrabold"
                  : "liquid-pill text-slate-300 hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                  isActive
                    ? "bg-slate-950/20 text-slate-950 font-bold"
                    : "bg-white/10 text-slate-300"
                }`}
              >
                {tabCounts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Daftar Order Dikelompokkan Per Hari */}
      {groupedByDay.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-6 text-center space-y-2">
          <PackageOpen
            className="mx-auto h-8 w-8 text-slate-500"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-white">
            {orders.length === 0
              ? "Belum ada transaksi order."
              : "Tidak ada order di tanggal atau filter ini."}
          </p>
          <p className="text-xs text-slate-400">
            {orders.length === 0
              ? "Tekan + Order Baru untuk mencatat cucian masuk pertama."
              : "Coba pilih 'Semua Hari' atau ubah kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([dateKey, dayOrders]) => {
            const dayHeading = formatDaySectionLabel(
              dateKey,
              dayOrders[0].createdAtIso,
              todayDateKey,
              yesterdayDateKey
            );

            return (
              <section key={dateKey} className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays
                      className="h-4 w-4 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-extrabold text-white">
                      {dayHeading}
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#1E293B] px-2.5 py-0.5 text-xs font-bold text-slate-300 tabular-nums">
                    {dayOrders.length} order
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {dayOrders.map((order) => {
                    const statusMeta =
                      ORDER_STATUS_META[order.status as OrderStatus] ??
                      ORDER_STATUS_META.diterima;
                    const paymentMeta =
                      PAYMENT_STATUS_META[
                        order.paymentStatus as PaymentStatus
                      ] ?? PAYMENT_STATUS_META.bayar_saat_ambil;
                    const remaining = Math.max(
                      0,
                      order.total - order.paidAmount
                    );

                    return (
                      <article
                        key={order.id}
                        className={`liquid-glass flex flex-col justify-between rounded-[24px] p-4 space-y-3 transition-all hover:border-white/25 ${
                          order.workPriority.level === "overdue"
                            ? "border-rose-500/60"
                            : order.isStaleReady ||
                                order.workPriority.level === "urgent"
                              ? "border-[#F59E0B]/60"
                              : ""
                        }`}
                      >
                        <Link
                          href={`/orders/${order.id}`}
                          className="block space-y-2 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-semibold text-[#10B981]">
                                  #{order.invoiceNo}
                                </span>
                                {order.orderType === "pickup" ? (
                                  <span className="inline-flex items-center rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300">
                                    Pickup
                                  </span>
                                ) : null}
                                {order.assignedEmployeeName ? (
                                  <span className="inline-flex items-center rounded-md bg-[#10B981]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                                    Karyawan: {order.assignedEmployeeName}
                                  </span>
                                ) : null}
                                {order.rackCode ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-200">
                                    Rak {order.rackCode}
                                  </span>
                                ) : null}
                                {order.workPriority.needsAttention ? (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                      order.workPriority.level === "overdue"
                                        ? "bg-rose-500/20 text-rose-300"
                                        : "bg-amber-500/20 text-amber-300"
                                    }`}
                                  >
                                    {order.workPriority.level === "overdue"
                                      ? "Lewat Target"
                                      : `Hari ke-${order.workPriority.dayNumber}`}
                                  </span>
                                ) : null}
                              </div>
                              <h3 className="mt-1 truncate text-base font-bold text-white">
                                {order.customerName}
                              </h3>
                            </div>

                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>

                          <p className="line-clamp-2 text-xs text-slate-300">
                            {order.itemsSummary}
                          </p>

                          {order.orderType === "pickup" && order.pickupAddress ? (
                            <p className="line-clamp-2 text-[11px] text-sky-200/85">
                              📍 {order.pickupAddress}
                            </p>
                          ) : null}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatRupiah(order.total)}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${paymentMeta.badgeClass}`}
                            >
                              {paymentMeta.label}
                            </span>
                            {remaining > 0 ? (
                              <span className="text-xs font-semibold text-[#F59E0B] tabular-nums">
                                Sisa {formatRupiah(remaining)}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Clock
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {order.estDoneAtIso
                                ? `Est. selesai: ${formatTanggalWIB(order.estDoneAtIso, { includeTime: true })}`
                                : `Masuk: ${formatTanggalWIB(order.createdAtIso, { includeTime: true })}`}
                            </span>
                          </div>
                        </Link>

                        {/* Bar Aksi Bawah Kartu: Google Maps (jika pickup/lokasi ada) & Detail Order */}
                        <div className="flex items-center justify-between gap-2 border-t border-slate-700/70 pt-2.5">
                          {order.mapsUrl ? (
                            <a
                              href={order.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/25"
                            >
                              <MapPin className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                              Google Maps
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              Outlet Helvix
                            </span>
                          )}

                          <Link
                            href={`/orders/${order.id}`}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#10B981] hover:text-white"
                          >
                            Detail
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
