"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Wallet,
  Wrench,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LogoutButton } from "@/components/LogoutButton";
import {
  HELVIX_BRAND,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type { WorkPriorityInfo } from "@/lib/orders";
import {
  KARYAWAN_RATE_PER_ITEM,
  calculateKaryawanSalary,
  getKaryawanNextStage,
  isKaryawanWorkCompleted,
} from "@/lib/payroll";

export interface KaryawanOrderItemDto {
  id: string;
  serviceName: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
  itemNote: string | null;
}

export interface KaryawanOrderDto {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string;
  orderType: string;
  pickupArea: string | null;
  pickupAddress: string | null;
  pickupSlot: string | null;
  mapsUrl: string | null;
  waCustomerUrl: string;
  rackCode: string | null;
  notes: string | null;
  total: number;
  paidAmount: number;
  remaining: number;
  paymentStatus: string;
  status: string;
  createdAtIso: string;
  estDoneAtIso: string | null;
  assignedAtIso: string | null;
  finishedAtIso: string | null;
  isFinishedToday: boolean;
  payoutSlipNo: string | null;
  totalQty: number;
  salary: number;
  items: KaryawanOrderItemDto[];
  workPriority: WorkPriorityInfo;
}

interface KaryawanDashboardClientProps {
  employee: {
    id: string;
    name: string;
    phone: string;
    role: "admin" | "karyawan";
  };
  todayLabel: string;
  availableOrders: KaryawanOrderDto[];
  myOrders: KaryawanOrderDto[];
}

export function KaryawanDashboardClient({
  employee,
  todayLabel,
  availableOrders,
  myOrders,
}: KaryawanDashboardClientProps) {
  const router = useRouter();
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"tersedia" | "tugas">("tersedia");
  const [deliveryPayMethod, setDeliveryPayMethod] = useState<
    Record<string, PaymentMethod>
  >({});

  // Order aktif mencakup dari diterima sampai siap_diambil (karena karyawan juga mengantarkan!)
  const myActiveOrders = useMemo(
    () => myOrders.filter((o) => o.status !== "diambil"),
    [myOrders]
  );
  const myWorkDoneOrders = useMemo(
    () => myOrders.filter((o) => isKaryawanWorkCompleted(o.status)),
    [myOrders]
  );
  const myDeliveredHistory = useMemo(
    () => myOrders.filter((o) => o.status === "diambil"),
    [myOrders]
  );

  const stats = useMemo(() => {
    const todayItems = myWorkDoneOrders
      .filter((o) => o.isFinishedToday)
      .reduce((sum, o) => sum + o.totalQty, 0);
    const totalCompletedItems = myWorkDoneOrders.reduce(
      (sum, o) => sum + o.totalQty,
      0
    );
    const unpaidItems = myWorkDoneOrders
      .filter((o) => !o.payoutSlipNo)
      .reduce((sum, o) => sum + o.totalQty, 0);
    const inProgressItems = myOrders
      .filter((o) => !isKaryawanWorkCompleted(o.status))
      .reduce((sum, o) => sum + o.totalQty, 0);

    return {
      todayItems,
      todaySalary: calculateKaryawanSalary(todayItems),
      totalCompletedItems,
      totalSalary: calculateKaryawanSalary(totalCompletedItems),
      unpaidItems,
      unpaidSalary: calculateKaryawanSalary(unpaidItems),
      inProgressItems,
      inProgressEstimatedSalary: calculateKaryawanSalary(inProgressItems),
    };
  }, [myOrders, myWorkDoneOrders]);

  async function handleClaim(order: KaryawanOrderDto) {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setBusyOrderId(order.id);
    try {
      const response = await fetch(`/api/karyawan/orders/${order.id}/claim`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal mengambil pesanan.");
        setBusyOrderId(null);
        router.refresh();
        return;
      }
      setFeedbackMsg(
        `Pesanan #${order.invoiceNo} (${order.totalQty} item) masuk ke daftar tugas Anda.`
      );
      setMobileTab("tugas");
      setBusyOrderId(null);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setBusyOrderId(null);
    }
  }

  async function handleAdvance(
    order: KaryawanOrderDto,
    settlePayment: boolean = false
  ) {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setBusyOrderId(order.id);
    const method = deliveryPayMethod[order.id] ?? "tunai";

    try {
      const response = await fetch(`/api/karyawan/orders/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          settlePayment && order.remaining > 0
            ? { settlePayment: true, paymentMethod: method }
            : {}
        ),
      });
      const data = (await response.json()) as {
        error?: string;
        order?: { status: string };
      };
      if (!response.ok || !data.order) {
        setErrorMsg(data.error ?? "Gagal memperbarui progres pesanan.");
        setBusyOrderId(null);
        router.refresh();
        return;
      }

      const nextMeta =
        ORDER_STATUS_META[data.order.status as OrderStatus]?.label ??
        data.order.status;
      setFeedbackMsg(
        data.order.status === "siap_diambil"
          ? `Mantap! #${order.invoiceNo} selesai dicuci (+${formatRupiah(order.salary)} untuk ${order.totalQty} item).`
          : data.order.status === "diambil"
            ? `Pesanan #${order.invoiceNo} selesai diantar / diambil pelanggan.`
            : `Status #${order.invoiceNo} diperbarui menjadi ${nextMeta}.`
      );
      setBusyOrderId(null);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setBusyOrderId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-50">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F172A]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/?preview=landing"
            className="flex min-w-0 items-center gap-2.5"
          >
            <HelvixLogo size={36} />
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-wider text-white sm:text-base">
                {HELVIX_BRAND.name} KARYAWAN
              </span>
              <span className="block text-[11px] font-medium text-[#10B981]">
                Cuci, Antar &amp; Upah Per Item
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {employee.role === "admin" ? (
              <Link
                href="/orders"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#10B981]/50 bg-[#10B981]/10 px-3 py-2 text-xs font-bold text-[#10B981] hover:bg-[#10B981]/20"
              >
                Kasir POS
              </Link>
            ) : (
              <Link
                href="/?preview=landing"
                className="liquid-pill inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
              >
                <Home className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span className="hidden sm:inline">Beranda</span>
              </Link>
            )}
            <LogoutButton redirectTo="/login" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-5 px-3.5 py-4 pb-20 sm:px-6 sm:py-5 lg:px-8">
        {/* Ringkasan Karyawan & Gaji */}
        <section className="liquid-glass-prism rounded-[28px] p-4 shadow-xl sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-3 py-1 text-[11px] font-bold text-[#10B981]">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Karyawan Helvix • Tarif {formatRupiah(KARYAWAN_RATE_PER_ITEM)}/item
              </span>
              <h1 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
                Halo, {employee.name}
              </h1>
              <p className="font-mono text-xs text-slate-300">
                +{employee.phone} • {todayLabel}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-2xl border border-[#10B981]/40 bg-[#0F172A]/85 px-4 py-3 text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Gaji Selesai
                </p>
                <p className="text-2xl font-black text-[#10B981] tabular-nums sm:text-3xl">
                  {formatRupiah(stats.totalSalary)}
                </p>
                <p className="text-[11px] text-slate-300">
                  {stats.totalCompletedItems} item selesai • Belum dibayar:{" "}
                  <strong className="text-[#F59E0B]">
                    {formatRupiah(stats.unpaidSalary)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.refresh()}
                aria-label="Muat ulang daftar pesanan"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#0F172A]/80 text-slate-300 hover:border-[#10B981] hover:text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#0F172A]/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Wallet className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span>Gaji Hari Ini</span>
              </div>
              <p className="mt-1 text-base font-extrabold text-[#10B981] tabular-nums">
                {formatRupiah(stats.todaySalary)}
              </p>
              <p className="text-[11px] text-slate-400">
                {stats.todayItems} item selesai
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F172A]/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Wrench className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Sedang Dicuci</span>
              </div>
              <p className="mt-1 text-base font-extrabold text-[#F59E0B] tabular-nums">
                {stats.inProgressItems} item
              </p>
              <p className="text-[11px] text-slate-400">
                Est. {formatRupiah(stats.inProgressEstimatedSalary)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F172A]/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <ClipboardCheck className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>Tugas Aktif / Antar</span>
              </div>
              <p className="mt-1 text-base font-extrabold text-white tabular-nums">
                {myActiveOrders.length} order
              </p>
              <p className="text-[11px] text-slate-400">
                {myDeliveredHistory.length} sudah diantar/diambil
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F172A]/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShoppingBag className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>Pesanan Tersedia</span>
              </div>
              <p className="mt-1 text-base font-extrabold text-white tabular-nums">
                {availableOrders.length} antrean
              </p>
              <p className="text-[11px] text-slate-400">Bebas diambil tim</p>
            </div>
          </div>
        </section>

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {feedbackMsg ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-[#10B981]/50 bg-[#10B981]/10 p-3.5 text-xs text-emerald-100"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </div>
        ) : null}

        {/* Mobile Tabs (Liquid Glass Segmented Pill) */}
        <div
          role="tablist"
          aria-label="Pilih daftar kerja"
          className="liquid-glass grid grid-cols-2 gap-1.5 rounded-full p-1 lg:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "tersedia"}
            onClick={() => setMobileTab("tersedia")}
            className={`min-h-[42px] rounded-full px-3 py-2 text-xs font-bold transition-all ${
              mobileTab === "tersedia"
                ? "liquid-btn-primary text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Pilih Pesanan ({availableOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "tugas"}
            onClick={() => setMobileTab("tugas")}
            className={`min-h-[42px] rounded-full px-3 py-2 text-xs font-bold transition-all ${
              mobileTab === "tugas"
                ? "liquid-btn-primary text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Tugas Saya ({myOrders.length})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Kolom 1: Pesanan Tersedia (Detail Lengkap seperti Papan Order) */}
          <section
            className={`liquid-glass rounded-[28px] p-4 sm:p-5 space-y-3 lg:col-span-6 ${
              mobileTab === "tersedia" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white sm:text-base">
                  Pesanan Tersedia ({availableOrders.length})
                </h2>
                <p className="text-[11px] text-slate-400">
                  Klik detail untuk melihat alamat lengkap, Maps &amp; nomor
                  pelanggan, atau ambil untuk dikerjakan / diantar.
                </p>
              </div>
              <Sparkles className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            </div>

            {availableOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-700/60 bg-[#0F172A] p-6 text-center text-xs text-slate-400">
                Semua pesanan aktif saat ini sudah memiliki karyawan penanggung
                jawab.
              </div>
            ) : (
              <div className="space-y-3">
                {availableOrders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status as OrderStatus] ??
                    ORDER_STATUS_META.diterima;
                  const paymentMeta =
                    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
                    PAYMENT_STATUS_META.bayar_saat_ambil;
                  const isBusy = busyOrderId === order.id;

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-slate-700/80 bg-[#0F172A] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#10B981]">
                              #{order.invoiceNo}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            {order.orderType === "pickup" ? (
                              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                Pickup / Antar
                              </span>
                            ) : null}
                            {order.workPriority.needsAttention ? (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  order.workPriority.level === "overdue"
                                    ? "bg-rose-500/20 text-rose-300"
                                    : "bg-amber-500/20 text-amber-300"
                                }`}
                              >
                                {order.workPriority.badgeText}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm font-bold text-white">
                            {order.customerName}{" "}
                            <span className="font-mono text-[11px] font-normal text-slate-400">
                              (+{order.customerPhone})
                            </span>
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className="inline-block rounded-lg bg-[#10B981]/15 px-2.5 py-1 text-xs font-extrabold text-[#10B981] tabular-nums">
                            +{formatRupiah(order.salary)}
                          </span>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {order.totalQty} item × {formatRupiah(KARYAWAN_RATE_PER_ITEM)}
                          </p>
                        </div>
                      </div>

                      <ul className="space-y-1 rounded-xl border border-slate-800 bg-[#1E293B]/60 px-3 py-2 text-xs text-slate-200">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-start justify-between gap-2"
                          >
                            <span>
                              <strong className="text-white">{item.qty}x</strong>{" "}
                              {item.serviceName}
                              {item.itemNote ? (
                                <span className="text-slate-400">
                                  {" "}
                                  ({item.itemNote})
                                </span>
                              ) : null}
                            </span>
                            <span className="shrink-0 text-slate-400 tabular-nums">
                              {formatRupiah(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.pickupAddress ? (
                        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100 space-y-1">
                          <p className="font-semibold text-sky-300">
                            Alamat Jemput / Antar
                            {order.pickupSlot ? ` (${order.pickupSlot})` : ""}:
                          </p>
                          <p>{order.pickupAddress}</p>
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2 text-[11px]">
                        <span className="text-slate-400">
                          Tagihan:{" "}
                          <strong className="text-white tabular-nums">
                            {formatRupiah(order.total)}
                          </strong>{" "}
                          {order.remaining > 0 ? (
                            <span className="text-[#F59E0B]">
                              (Sisa {formatRupiah(order.remaining)})
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${paymentMeta.badgeClass}`}
                        >
                          {paymentMeta.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          Masuk:{" "}
                          {formatTanggalWIB(order.createdAtIso, {
                            includeTime: true,
                          })}
                          {order.rackCode ? ` • Rak ${order.rackCode}` : ""}
                        </span>
                        {order.estDoneAtIso ? (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Target:{" "}
                            {formatTanggalWIB(order.estDoneAtIso, {
                              includeTime: false,
                            })}
                          </span>
                        ) : null}
                      </div>

                      {order.notes ? (
                        <p className="text-[11px] italic text-slate-300">
                          Catatan: {order.notes}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleClaim(order)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              Mengambil...
                            </>
                          ) : (
                            <>
                              <Package className="h-4 w-4" aria-hidden="true" />
                              Ambil &amp; Kerjakan
                            </>
                          )}
                        </button>

                        {order.mapsUrl ? (
                          <a
                            href={order.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400"
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            Maps
                          </a>
                        ) : null}

                        <Link
                          href={`/karyawan/orders/${order.id}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#10B981]"
                        >
                          Detail
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Kolom 2: Tugas Saya (Dicuci -> Siap Diantar -> Selesai Diantar/Diambil) */}
          <section
            className={`liquid-glass rounded-[28px] p-4 sm:p-5 space-y-4 lg:col-span-6 ${
              mobileTab === "tugas" ? "block" : "hidden lg:block"
            }`}
          >
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                Tugas Saya ({myActiveOrders.length} Aktif / Perlu Diantar)
              </h2>
              <p className="text-[11px] text-slate-400">
                Perbarui status sampai{" "}
                <strong className="text-[#10B981]">
                  Selesai Diantar / Sudah Diambil
                </strong>{" "}
                beserta pelunasan bila masih ada sisa tagihan.
              </p>
            </div>

            {myActiveOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-700/60 bg-[#0F172A] p-5 text-center text-xs text-slate-400">
                Belum ada pesanan aktif atau perlu diantar. Pilih pesanan dari
                daftar <strong className="text-white">Pesanan Tersedia</strong>.
              </div>
            ) : (
              <div className="space-y-3">
                {myActiveOrders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status as OrderStatus] ??
                    ORDER_STATUS_META.diterima;
                  const paymentMeta =
                    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
                    PAYMENT_STATUS_META.bayar_saat_ambil;
                  const nextStage = getKaryawanNextStage(order.status);
                  const isBusy = busyOrderId === order.id;
                  const needsPayOnDelivery =
                    nextStage?.nextStatus === "diambil" && order.remaining > 0;
                  const chosenMethod = deliveryPayMethod[order.id] ?? "tunai";

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-[#10B981]/35 bg-[#0F172A] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#10B981]">
                              #{order.invoiceNo}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${paymentMeta.badgeClass}`}
                            >
                              {paymentMeta.label}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-bold text-white">
                            {order.customerName}{" "}
                            <span className="font-mono text-[11px] font-normal text-slate-400">
                              (+{order.customerPhone})
                            </span>
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-extrabold text-[#10B981] tabular-nums">
                            Upah {formatRupiah(order.salary)}
                          </span>
                          <p className="text-[10px] text-slate-400">
                            {order.totalQty} item
                          </p>
                        </div>
                      </div>

                      <ul className="space-y-1 rounded-xl border border-slate-800 bg-[#1E293B]/60 px-3 py-2 text-xs text-slate-200">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-start justify-between gap-2"
                          >
                            <span>
                              <strong className="text-white">{item.qty}x</strong>{" "}
                              {item.serviceName}
                              {item.itemNote ? (
                                <span className="text-slate-400">
                                  {" "}
                                  ({item.itemNote})
                                </span>
                              ) : null}
                            </span>
                            <span className="text-slate-400 tabular-nums">
                              {formatRupiah(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.pickupAddress ? (
                        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100 space-y-1">
                          <p className="font-semibold text-sky-300">
                            Alamat Antar / Jemput
                            {order.pickupSlot ? ` (${order.pickupSlot})` : ""}:
                          </p>
                          <p>{order.pickupAddress}</p>
                        </div>
                      ) : null}

                      {order.notes ? (
                        <p className="text-[11px] italic text-slate-300">
                          Catatan: {order.notes}
                        </p>
                      ) : null}

                      {/* Aksi Maps, WA Pelanggan & Detail Order */}
                      <div className="flex flex-wrap gap-2">
                        {order.mapsUrl ? (
                          <a
                            href={order.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-500/15 border border-[#10B981]/40 px-3 py-1.5 text-[11px] font-bold text-[#10B981] hover:bg-emerald-500/25"
                          >
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            Google Maps
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : null}

                        <a
                          href={order.waCustomerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-[#10B981]"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5 text-[#10B981]"
                            aria-hidden="true"
                          />
                          WA Pelanggan
                        </a>

                        <Link
                          href={`/karyawan/orders/${order.id}`}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-1.5 text-[11px] font-semibold text-white hover:border-[#10B981]"
                        >
                          Detail Order
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>

                      {nextStage ? (
                        <div className="space-y-2 pt-1">
                          {needsPayOnDelivery ? (
                            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#1E293B] p-2.5 space-y-2 text-[11px]">
                              <p className="font-semibold text-amber-200">
                                Sisa tagihan {formatRupiah(order.remaining)} — pilih
                                metode bayar saat antar:
                              </p>
                              <div className="grid grid-cols-3 gap-1.5">
                                {PAYMENT_METHODS.map((m) => (
                                  <button
                                    key={m}
                                    type="button"
                                    onClick={() =>
                                      setDeliveryPayMethod((prev) => ({
                                        ...prev,
                                        [order.id]: m,
                                      }))
                                    }
                                    className={`min-h-[36px] rounded-lg border px-2 py-1 text-[11px] font-bold ${
                                      chosenMethod === m
                                        ? "border-[#10B981] bg-[#10B981]/20 text-[#10B981]"
                                        : "border-slate-700 bg-[#0F172A] text-slate-300"
                                    }`}
                                  >
                                    {PAYMENT_METHOD_META[m].label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAdvance(order, needsPayOnDelivery)
                            }
                            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                              nextStage.nextStatus === "diambil"
                                ? "bg-[#10B981] text-slate-950 hover:bg-emerald-400"
                                : nextStage.nextStatus === "siap_diambil"
                                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                                  : "bg-sky-500 text-slate-950 hover:bg-sky-400"
                            }`}
                          >
                            {isBusy ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                Memperbarui status...
                              </>
                            ) : (
                              <>
                                <span>
                                  {needsPayOnDelivery
                                    ? `${nextStage.actionLabel} & Lunasi (${PAYMENT_METHOD_META[chosenMethod].label})`
                                    : nextStage.actionLabel}
                                </span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </>
                            )}
                          </button>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}

            {/* Riwayat Selesai Dikerjakan (Siap Diambil & Sudah Diantar) */}
            <div className="border-t border-slate-700/80 pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Selesai Dikerjakan ({myWorkDoneOrders.length})
                </h3>
                <span className="text-xs font-extrabold text-[#10B981] tabular-nums">
                  {formatRupiah(stats.totalSalary)}
                </span>
              </div>

              {myWorkDoneOrders.length === 0 ? (
                <p className="rounded-xl bg-[#0F172A] p-3 text-center text-xs text-slate-400">
                  Belum ada pesanan yang selesai Anda kerjakan.
                </p>
              ) : (
                <div className="space-y-2">
                  {myWorkDoneOrders.slice(0, 15).map((order) => {
                    const statusMeta =
                      ORDER_STATUS_META[order.status as OrderStatus] ??
                      ORDER_STATUS_META.siap_diambil;
                    return (
                      <Link
                        key={order.id}
                        href={`/karyawan/orders/${order.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0F172A] px-3 py-2.5 text-xs hover:border-slate-600"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-bold text-[#10B981]">
                              #{order.invoiceNo}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            {order.payoutSlipNo ? (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                Dibayar ({order.payoutSlipNo})
                              </span>
                            ) : (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                Menunggu Gaji
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-slate-300">
                            {order.customerName} • {order.totalQty} item
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-extrabold text-[#10B981] tabular-nums">
                            +{formatRupiah(order.salary)}
                          </p>
                          {order.finishedAtIso ? (
                            <p className="text-[10px] text-slate-400">
                              {formatTanggalWIB(order.finishedAtIso, {
                                includeTime: false,
                              })}
                            </p>
                          ) : null}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
