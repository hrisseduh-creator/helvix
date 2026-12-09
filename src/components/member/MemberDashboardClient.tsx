"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BadgePercent,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  History,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LogoutButton } from "@/components/LogoutButton";
import type { ReceiptOrderItem } from "@/components/OrderReceiptCard";
import { ReceiptModalButton } from "@/components/ReceiptModalButton";
import { MadiunPickupMap } from "@/components/member/MadiunPickupMap";
import {
  HELVIX_BRAND,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PICKUP_SLOTS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import { calculateOrderTotals } from "@/lib/calculations";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import {
  FREE_WASH_MAX_DISCOUNT,
  POINT_RUPIAH_VALUE,
  calculateEarnedPoints,
  calculateMemberOrderPricing,
  getMemberTier,
  type MemberStampStatus,
} from "@/lib/loyalty";
import { getOrderProgressStep } from "@/lib/orders";
import { buildGoogleMapsPinUrl, type GeoPoint } from "@/lib/map";
import type { ServiceDto } from "@/lib/queries";
import { buildTrackingUrl, buildWhatsAppUrl } from "@/lib/whatsapp";

export interface MemberOrderDto {
  id: string;
  invoiceNo: string;
  trackToken: string;
  orderType: string;
  pickupArea: string | null;
  pickupAddress: string | null;
  pickupLat: number | null;
  pickupLng: number | null;
  pickupSlot: string | null;
  status: string;
  paymentStatus: string;
  total: number;
  paidAmount: number;
  pointsEarned: number;
  pointsRedeemed: number;
  estDoneAtIso: string | null;
  createdAtIso: string;
  itemsSummary: string;
  items: ReceiptOrderItem[];
}

export interface MemberPointLogDto {
  id: string;
  points: number;
  type: string;
  description: string;
  createdAtIso: string;
}

interface MemberDashboardClientProps {
  appBaseUrl: string;
  member: {
    id: string;
    name: string;
    phone: string;
    points: number;
    defaultAddress: string | null;
  };
  totalOrdersCount: number;
  activeOrdersCount: number;
  stampStats: MemberStampStatus;
  services: ServiceDto[];
  orders: MemberOrderDto[];
  pointLogs: MemberPointLogDto[];
}

export function MemberDashboardClient({
  appBaseUrl,
  member,
  totalOrdersCount,
  activeOrdersCount,
  stampStats,
  services,
  orders,
  pointLogs,
}: MemberDashboardClientProps) {
  const router = useRouter();
  const tier = getMemberTier(member.points);

  useEffect(() => {
    const syncFresh = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };
    document.addEventListener("visibilitychange", syncFresh);
    window.addEventListener("focus", syncFresh);
    return () => {
      document.removeEventListener("visibilitychange", syncFresh);
      window.removeEventListener("focus", syncFresh);
    };
  }, [router]);

  const [showPickupForm, setShowPickupForm] = useState(false);
  const [mobileTab, setMobileTab] = useState<"orders" | "points">("orders");

  // Form Pickup Order
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [pickupArea, setPickupArea] = useState<string>("Kota Madiun");
  const [pickupAddress, setPickupAddress] = useState(
    member.defaultAddress ?? ""
  );
  const [pickupPoint, setPickupPoint] = useState<GeoPoint | null>(null);
  const [pickupSlot, setPickupSlot] = useState<string>(PICKUP_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [useFreeVoucher, setUseFreeVoucher] = useState(false);
  const [saveDefaultAddress, setSaveDefaultAddress] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    invoiceNo: string;
    trackToken: string;
    total: number;
    pointsRedeemed: number;
  } | null>(null);

  const totals = useMemo(() => {
    return calculateOrderTotals(
      services.map((svc) => ({
        serviceId: svc.id,
        serviceName: svc.name,
        unitPrice: svc.price,
        qty: quantities[svc.id] ?? 0,
      }))
    );
  }, [services, quantities]);

  const pricing = useMemo(
    () =>
      calculateMemberOrderPricing({
        subtotal: totals.total,
        availableFreeVouchers: stampStats.availableFreeVouchers,
        useFreeVoucher,
        availablePoints: member.points,
        requestedPoints: redeemPoints,
      }),
    [
      totals.total,
      stampStats.availableFreeVouchers,
      useFreeVoucher,
      member.points,
      redeemPoints,
    ]
  );

  const estimatedEarnedPoints = useMemo(
    () => calculateEarnedPoints(pricing.finalTotal),
    [pricing.finalTotal]
  );

  const maxSpendablePoints = useMemo(() => {
    const subtotalAfterVoucher = Math.max(
      0,
      totals.total - pricing.freeVoucherDiscount
    );
    if (member.points <= 0 || subtotalAfterVoucher <= 0) return 0;
    const maxBySubtotal = Math.floor(subtotalAfterVoucher / POINT_RUPIAH_VALUE);
    return Math.min(member.points, maxBySubtotal);
  }, [member.points, totals.total, pricing.freeVoucherDiscount]);

  function updateQty(serviceId: string, delta: number) {
    setQuantities((prev) => ({
      ...prev,
      [serviceId]: Math.max(0, (prev[serviceId] ?? 0) + delta),
    }));
    if (errorMsg) setErrorMsg(null);
  }

  async function handleSubmitPickup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setCreatedResult(null);

    if (totals.items.length === 0 || totals.totalQty <= 0) {
      setErrorMsg("Pilih minimal 1 layanan cuci satuan terlebih dahulu.");
      return;
    }

    if (!pickupAddress.trim() || pickupAddress.trim().length < 8) {
      setErrorMsg(
        "Masukkan alamat lengkap penjemputan (nama jalan, nomor rumah, atau patokan)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/member/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: totals.items.map((item) => ({
            serviceId: item.serviceId,
            qty: item.qty,
          })),
          pickupArea,
          pickupAddress: pickupAddress.trim(),
          pickupLat: pickupPoint?.lat ?? null,
          pickupLng: pickupPoint?.lng ?? null,
          pickupSlot,
          notes: notes.trim(),
          redeemPoints,
          useFreeVoucher,
          saveDefaultAddress,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        order?: {
          invoiceNo: string;
          trackToken: string;
          total: number;
          pointsRedeemed: number;
        };
      };

      if (!response.ok || !data.order) {
        setErrorMsg(data.error ?? "Gagal mengirim order pickup. Coba lagi.");
        setSubmitting(false);
        return;
      }

      setCreatedResult(data.order);
      setQuantities({});
      setNotes("");
      setRedeemPoints(0);
      setUseFreeVoucher(false);
      setSubmitting(false);
      setShowPickupForm(false);
      setMobileTab("orders");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Periksa koneksi Anda.");
      setSubmitting(false);
    }
  }

  const tierProgressPercent =
    tier.name === "Member Platinum"
      ? 100
      : tier.name === "Member Gold"
        ? Math.min(100, Math.round(((member.points - 1500) / 1500) * 100))
        : Math.min(100, Math.round((member.points / 1500) * 100));

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-50">
      {/* Header Member */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F172A]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/?preview=landing" className="flex items-center gap-2.5">
            <HelvixLogo size={36} />
            <div>
              <span className="block text-sm font-extrabold tracking-wider text-white sm:text-base">
                {HELVIX_BRAND.name} MEMBER
              </span>
              <span className="block text-[11px] font-medium text-[#10B981]">
                {HELVIX_BRAND.tagline}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/?preview=landing"
              className="liquid-pill inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
            >
              <Home className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>
            <LogoutButton redirectTo="/login" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-5 px-3.5 py-4 pb-20 sm:space-y-6 sm:px-6 sm:py-5 lg:px-8">
        {/* Alfagift-Style Member Loyalty Card */}
        <section>
          <div className="liquid-glass-prism relative overflow-hidden rounded-[28px] p-4 sm:p-6 shadow-xl">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-bold text-[#F59E0B]">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  {tier.name}
                </span>
                <h1 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
                  Halo, {member.name}
                </h1>
                <p className="font-mono text-xs text-emerald-200/80">
                  +{member.phone}
                </p>
              </div>

              <div className="rounded-2xl border border-[#10B981]/40 bg-[#0F172A]/80 px-4 py-3 text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Helvix Poin Kamu
                </p>
                <p className="text-2xl font-black text-[#10B981] tabular-nums sm:text-3xl">
                  {member.points.toLocaleString("id-ID")}
                </p>
                <p className="text-[11px] text-amber-300">
                  Setara potongan{" "}
                  {formatRupiah(member.points * POINT_RUPIAH_VALUE)}
                </p>
              </div>
            </div>

            {/* Tier Progress & Member Stamp */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">
                    {tier.nextTierLabel
                      ? `${tier.pointsToNext} poin lagi menuju ${tier.nextTierLabel}`
                      : "Level tertinggi Member Platinum aktif!"}
                  </span>
                  <span className="font-bold text-[#10B981] tabular-nums">
                    {tierProgressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all"
                    style={{ width: `${tierProgressPercent}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#F59E0B]/30 bg-[#0F172A]/65 px-3 py-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#F59E0B]">
                    Member Stamp (Cuci 5x Gratis 1x)
                  </span>
                  {stampStats.availableFreeVouchers > 0 ? (
                    <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 font-extrabold text-[#10B981]">
                      {stampStats.availableFreeVouchers}x Cuci Gratis Siap!
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-white">
                      {stampStats.stampProgress}/5 item
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`h-2 flex-1 rounded-full ${
                        idx < stampStats.stampProgress
                          ? stampStats.availableFreeVouchers > 0
                            ? "bg-[#10B981]"
                            : "bg-[#F59E0B]"
                          : "bg-slate-800"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                  <span>
                    Selesai:{" "}
                    <strong className="text-white tabular-nums">
                      {stampStats.totalCompletedItems} item
                    </strong>{" "}
                    ({stampStats.totalCompletedOrders} transaksi) •{" "}
                    {stampStats.availableFreeVouchers > 0
                      ? `Bisa klaim gratis Rp 30.000 (+${stampStats.itemsUntilNextVoucher} item lagi untuk voucher ke-${stampStats.earnedVouchersTotal + 1})`
                      : `${stampStats.itemsUntilNextVoucher} item selesai lagi untuk Cuci Gratis Rp 30.000`}
                  </span>
                  {stampStats.availableFreeVouchers > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setUseFreeVoucher(true);
                        setShowPickupForm(true);
                      }}
                      className="rounded-lg bg-[#10B981] px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      Pakai Cuci Gratis
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Ringkasan & Tombol Order Pickup di samping 10 pt per Rp 1.000 */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4 text-center sm:grid-cols-4">
              <div className="rounded-xl bg-[#0F172A]/60 p-2.5">
                <p className="text-base font-extrabold text-white tabular-nums">
                  {totalOrdersCount}
                </p>
                <p className="text-[11px] text-slate-300">Total Order</p>
              </div>
              <div className="rounded-xl bg-[#0F172A]/60 p-2.5">
                <p className="text-base font-extrabold text-[#F59E0B] tabular-nums">
                  {activeOrdersCount}
                </p>
                <p className="text-[11px] text-slate-300">Sedang Proses</p>
              </div>
              <div className="rounded-xl bg-[#0F172A]/60 p-2.5">
                <p className="text-base font-extrabold text-[#10B981] tabular-nums">
                  10 pt
                </p>
                <p className="text-[11px] text-slate-300">per Rp 1.000</p>
              </div>
              <button
                id="togglePickupFormBtn"
                type="button"
                onClick={() => setShowPickupForm((prev) => !prev)}
                aria-expanded={showPickupForm}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl px-2.5 py-2 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  showPickupForm
                    ? "border border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]"
                    : "liquid-btn-primary text-slate-950"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold sm:text-sm">
                  {showPickupForm ? (
                    <>
                      <X className="h-4 w-4" aria-hidden="true" />
                      Tutup Form
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4" aria-hidden="true" />
                      Order Pickup
                    </>
                  )}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    showPickupForm ? "text-amber-200" : "text-slate-900"
                  }`}
                >
                  {showPickupForm ? "Kembali ke Pesanan" : "Jemput dari Rumah"}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Banner Sukses Order Pickup (muncul saat kembali ke Dashboard Member) */}
        {createdResult && !showPickupForm ? (
          <div
            role="status"
            className="space-y-3 rounded-2xl border border-[#10B981]/50 bg-[#10B981]/15 p-4 text-xs text-emerald-100"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-white">
                    Order Pickup #{createdResult.invoiceNo} Berhasil Dibuat!
                  </p>
                  <p className="mt-0.5">
                    Total tagihan:{" "}
                    <strong>{formatRupiah(createdResult.total)}</strong>
                    {createdResult.pointsRedeemed > 0
                      ? ` (Tukar ${createdResult.pointsRedeemed} poin)`
                      : ""}
                    . Tim Helvix akan menjemput sesuai lokasi peta &amp; jadwal.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreatedResult(null)}
                aria-label="Tutup notifikasi"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                href={`/track/${createdResult.trackToken}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2 font-bold text-slate-950 hover:bg-emerald-400"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Lihat Timeline Order
              </Link>
              <a
                href={buildWhatsAppUrl(
                  HELVIX_BRAND.adminWaNumber,
                  `Halo Admin Helvix 👋 Saya ${member.name} baru saja order pickup *Nota #${createdResult.invoiceNo}* dari Dashboard Member. Mohon konfirmasi penjemputannya ya!`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 font-bold text-white hover:border-[#10B981]"
              >
                <MessageCircle
                  className="h-3.5 w-3.5 text-[#10B981]"
                  aria-hidden="true"
                />
                Konfirmasi ke Admin WA
              </a>
            </div>
          </div>
        ) : null}

        {/* Form Order Pickup (Hanya tampil jika tombol Order Pickup diklik) */}
        {showPickupForm ? (
          <section id="pesan-pickup">
            <form
              onSubmit={handleSubmitPickup}
              className="rounded-3xl border border-[#10B981]/40 bg-[#1E293B] p-4 sm:p-6 space-y-5"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-white sm:text-lg">
                    Order Cuci Satuan dari Rumah
                  </h2>
                  <p className="text-xs text-slate-400">
                    Pilih layanan, tandai lokasi pickup di peta Kota Madiun, lalu
                    pesan.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#10B981]/15 px-2.5 py-1 text-xs font-bold text-[#10B981]">
                    {totals.totalQty} item
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPickupForm(false)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Kembali
                  </button>
                </div>
              </div>

              {/* Pilih Layanan (7 layanan cuci biasa) */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  1. Pilih Layanan Cuci Satuan
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {services.map((service) => {
                    const qty = quantities[service.id] ?? 0;
                    return (
                      <div
                        key={service.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          qty > 0
                            ? "border-[#10B981]/60 bg-[#0F172A]"
                            : "border-slate-700/80 bg-[#0F172A]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              {service.category}
                            </p>
                            <p className="text-sm font-semibold text-white">
                              {service.name}
                            </p>
                            <p className="text-xs font-bold text-[#10B981] tabular-nums">
                              {formatRupiah(service.price)}{" "}
                              <span className="font-normal text-slate-400">
                                / {service.unit}
                              </span>
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateQty(service.id, -1)}
                              disabled={qty === 0}
                              aria-label={`Kurangi ${service.name}`}
                              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600 bg-[#1E293B] text-white disabled:opacity-40"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span className="w-6 text-center text-sm font-bold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(service.id, 1)}
                              aria-label={`Tambah ${service.name}`}
                              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981] text-slate-950 hover:bg-emerald-400"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pilih Lokasi Pickup dengan Peta Kota Madiun */}
              <div className="space-y-4 border-t border-slate-700/70 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <MapPin
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                  2. Pilih Lokasi di Peta &amp; Jadwal Pickup
                </p>

                <MadiunPickupMap
                  selectedPoint={pickupPoint}
                  onSelectLocation={({ lat, lng, area, suggestedAddress }) => {
                    setPickupPoint({ lat, lng });
                    setPickupArea(area);
                    if (suggestedAddress) {
                      setPickupAddress(suggestedAddress);
                    }
                    if (errorMsg) setErrorMsg(null);
                  }}
                />

                <div>
                  <label
                    htmlFor="pickupAddress"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Alamat Lengkap Penjemputan &amp; Patokan{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="pickupAddress"
                    rows={2}
                    placeholder="Contoh: Jl. Pahlawan No. 15, RT 02 RW 01, depan Alfamart"
                    value={pickupAddress}
                    onChange={(e) => {
                      setPickupAddress(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className="w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                  />
                  <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={saveDefaultAddress}
                      onChange={(e) => setSaveDefaultAddress(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 accent-[#10B981]"
                    />
                    Simpan sebagai alamat pickup utama saya
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-300">
                    Pilih Jadwal Jemput
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {PICKUP_SLOTS.map((slot) => {
                      const selected = pickupSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setPickupSlot(slot)}
                          aria-pressed={selected}
                          className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                            selected
                              ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                              : "border-slate-600 bg-[#0F172A] text-slate-300 hover:border-slate-500"
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="memberNotes"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Catatan Barang (opsional)
                  </label>
                  <input
                    id="memberNotes"
                    type="text"
                    placeholder="Contoh: 1 sepatu putih, 1 helm hitam di teras"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>
              </div>

              {/* Tukar Voucher Stamp 5+1, Poin & Ringkasan */}
              <div className="space-y-3 rounded-2xl border border-slate-700 bg-[#0F172A] p-4">
                {stampStats.availableFreeVouchers > 0 ? (
                  <div className="rounded-xl border border-[#10B981]/50 bg-[#10B981]/10 p-3">
                    <label className="flex cursor-pointer items-start justify-between gap-3">
                      <span className="flex items-start gap-2.5 text-xs">
                        <input
                          id="useFreeVoucherToggle"
                          type="checkbox"
                          checked={useFreeVoucher}
                          onChange={(e) => setUseFreeVoucher(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-[#10B981]"
                        />
                        <span>
                          <strong className="block text-[#10B981]">
                            Pakai 1 Voucher Cuci Gratis 5+1 ({stampStats.availableFreeVouchers} tersedia)
                          </strong>
                          <span className="text-[11px] text-slate-300">
                            Gratis 1 layanan standar hingga{" "}
                            {formatRupiah(FREE_WASH_MAX_DISCOUNT)}.
                          </span>
                        </span>
                      </span>
                      {pricing.freeVoucherDiscount > 0 ? (
                        <span className="shrink-0 text-xs font-extrabold text-[#10B981] tabular-nums">
                          -{formatRupiah(pricing.freeVoucherDiscount)}
                        </span>
                      ) : null}
                    </label>
                  </div>
                ) : null}

                {member.points > 0 ? (
                  <div className="space-y-2.5 border-b border-slate-800 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-[#F59E0B]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Tukar Helvix Poin (Saldo: {member.points.toLocaleString("id-ID")} poin)
                      </span>
                      {pricing.pointDiscountAmount > 0 ? (
                        <span className="font-bold text-[#10B981]">
                          -{formatRupiah(pricing.pointDiscountAmount)}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setRedeemPoints(0)}
                        className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          redeemPoints === 0
                            ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]"
                            : "border-slate-700 bg-[#1E293B] text-slate-300"
                        }`}
                      >
                        Tidak Tukar
                      </button>

                      {maxSpendablePoints > 0 ? (
                        <button
                          id="spendAllPointsBtn"
                          type="button"
                          onClick={() => setRedeemPoints(maxSpendablePoints)}
                          className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            redeemPoints === maxSpendablePoints &&
                            redeemPoints > 0
                              ? "border-[#10B981] bg-[#10B981]/20 text-[#10B981]"
                              : "border-[#10B981]/40 bg-[#1E293B] text-[#10B981] hover:border-[#10B981]"
                          }`}
                        >
                          Pakai Semua ({maxSpendablePoints.toLocaleString("id-ID")} Poin = -{formatRupiah(maxSpendablePoints * POINT_RUPIAH_VALUE)})
                        </button>
                      ) : null}
                    </div>

                    {totals.total > 0 ? (
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="redeemPointsInput"
                          className="text-[11px] text-slate-400 shrink-0"
                        >
                          Atau isi jumlah poin:
                        </label>
                        <input
                          id="redeemPointsInput"
                          type="number"
                          min={0}
                          max={maxSpendablePoints}
                          value={redeemPoints}
                          onChange={(e) => {
                            const val = Number.parseInt(e.target.value || "0", 10);
                            setRedeemPoints(
                              Number.isFinite(val) ? Math.max(0, val) : 0
                            );
                          }}
                          className="min-h-[38px] w-28 rounded-lg border border-slate-600 bg-[#1E293B] px-2.5 py-1 text-xs font-bold text-white tabular-nums focus:border-[#10B981] focus:outline-none"
                        />
                        <span className="text-[11px] text-slate-400">
                          (maks. {maxSpendablePoints})
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Subtotal Layanan</span>
                    <span className="tabular-nums">
                      {formatRupiah(totals.total)}
                    </span>
                  </div>
                  {pricing.freeVoucherDiscount > 0 ? (
                    <div className="flex items-center justify-between text-[#10B981]">
                      <span>Voucher Cuci Gratis 5+1</span>
                      <span className="tabular-nums">
                        -{formatRupiah(pricing.freeVoucherDiscount)}
                      </span>
                    </div>
                  ) : null}
                  {pricing.pointDiscountAmount > 0 ? (
                    <div className="flex items-center justify-between text-[#10B981]">
                      <span>Potongan Poin ({pricing.redeemedPoints} poin)</span>
                      <span className="tabular-nums">
                        -{formatRupiah(pricing.pointDiscountAmount)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between pt-1 text-base font-extrabold text-white">
                    <span>Total Estimasi Bayar</span>
                    <span className="tabular-nums">
                      {formatRupiah(pricing.finalTotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {pricing.finalTotal === 0 ? (
                      <strong className="text-[#10B981]">
                        Lunas penuh dengan promo/poin member!
                      </strong>
                    ) : (
                      <>
                        Bayar Akhir saat jemput / antar • Estimasi dapat{" "}
                        <strong className="text-[#10B981]">
                          +{estimatedEarnedPoints} Poin
                        </strong>{" "}
                        setelah lunas
                      </>
                    )}
                  </p>
                  {totals.totalQty >= 2 ? (
                    <p className="text-[11px] font-bold text-sky-300">
                      ✓ Promo Aktif: Gratis Antar-Jemput Kota Madiun (Min. 2 Item)
                    </p>
                  ) : totals.totalQty === 1 ? (
                    <p className="text-[11px] text-amber-300">
                      Tips Promo: Tambah 1 item lagi untuk Gratis Antar-Jemput Kota Madiun!
                    </p>
                  ) : null}
                </div>

                {errorMsg ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errorMsg}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Mengirim Order Pickup...
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4" aria-hidden="true" />
                      Pesan Pickup Sekarang
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        ) : (
          /* Dashboard Default: Langsung tampilkan Menu Pesanan & Riwayat Poin */
          <div className="space-y-4">
            {/* Tab Switcher Mobile (< lg) Liquid Glass Segmented Pill */}
            <div
              role="tablist"
              aria-label="Menu Member"
              className="liquid-glass grid grid-cols-2 gap-1.5 rounded-full p-1 lg:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "orders"}
                onClick={() => setMobileTab("orders")}
                className={`min-h-[42px] rounded-full px-3 py-2 text-xs font-bold transition-all ${
                  mobileTab === "orders"
                    ? "liquid-btn-primary text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Pesanan Saya ({orders.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === "points"}
                onClick={() => setMobileTab("points")}
                className={`min-h-[42px] rounded-full px-3 py-2 text-xs font-bold transition-all ${
                  mobileTab === "points"
                    ? "liquid-btn-primary text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Riwayat Poin ({pointLogs.length})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Menu Pesanan Member */}
              <section
                className={`liquid-glass rounded-[28px] p-4 sm:p-5 space-y-3 lg:col-span-7 ${
                  mobileTab === "orders" ? "block" : "hidden lg:block"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package
                      className="h-4 w-4 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-bold text-white sm:text-base">
                      Pesanan &amp; Progres Cucian Saya
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPickupForm(true)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#10B981]/15 px-3 py-1.5 text-[11px] font-bold text-[#10B981] hover:bg-[#10B981]/25"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Order Pickup
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="rounded-2xl bg-[#0F172A] p-4 text-center text-xs text-slate-400">
                    Belum ada pesanan. Klik tombol <strong>Order Pickup</strong>{" "}
                    di kartu member di atas untuk memesan dari rumah!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => {
                      const statusMeta =
                        ORDER_STATUS_META[order.status as OrderStatus] ??
                        ORDER_STATUS_META.diterima;
                      const paymentMeta =
                        PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
                        PAYMENT_STATUS_META.bayar_saat_ambil;
                      const progress = getOrderProgressStep(order.status);

                      return (
                        <article
                          key={order.id}
                          className="rounded-2xl border border-slate-700/80 bg-[#0F172A] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-[#10B981]">
                                  #{order.invoiceNo}
                                </span>
                                {order.orderType === "pickup" ? (
                                  <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                    Pickup Rumah
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-1 text-xs text-slate-300">
                                {order.itemsSummary}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>

                          {order.pickupArea || order.pickupSlot || order.pickupLat !== null ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                              <span>
                                {order.pickupArea ?? ""}{" "}
                                {order.pickupSlot ? `• ${order.pickupSlot}` : ""}
                              </span>
                              {order.pickupLat !== null && order.pickupLng !== null ? (
                                <a
                                  href={buildGoogleMapsPinUrl(
                                    order.pickupLat,
                                    order.pickupLng
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#10B981] hover:underline"
                                >
                                  <MapPin className="h-3 w-3" aria-hidden="true" />
                                  Titik Peta
                                </a>
                              ) : null}
                            </div>
                          ) : null}

                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-[#10B981]"
                              style={{ width: `${progress.percent}%` }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white tabular-nums">
                                {formatRupiah(order.total)}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${paymentMeta.badgeClass}`}
                              >
                                {paymentMeta.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <ReceiptModalButton
                                variant="compact"
                                label="Nota"
                                order={{
                                  invoiceNo: order.invoiceNo,
                                  customerName: member.name,
                                  createdAt: order.createdAtIso,
                                  total: order.total,
                                  paidAmount: order.paidAmount,
                                  paymentStatus: order.paymentStatus,
                                  orderType: order.orderType,
                                  pickupArea: order.pickupArea,
                                  pointsRedeemed: order.pointsRedeemed,
                                  items: order.items,
                                }}
                                trackingUrl={buildTrackingUrl(
                                  appBaseUrl,
                                  order.trackToken
                                )}
                              />
                              <Link
                                href={`/track/${order.trackToken}`}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#1E293B] px-2.5 py-1 text-[11px] font-bold text-[#10B981] hover:bg-slate-700"
                              >
                                Timeline
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Riwayat Helvix Poin */}
              <section
                className={`rounded-3xl border border-slate-700/80 bg-[#1E293B] p-4 sm:p-5 space-y-3 lg:col-span-5 ${
                  mobileTab === "points" ? "block" : "hidden lg:block"
                }`}
              >
                <div className="flex items-center gap-2">
                  <History
                    className="h-4 w-4 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    Riwayat Helvix Poin
                  </h2>
                </div>

                {pointLogs.length === 0 ? (
                  <p className="rounded-2xl bg-[#0F172A] p-4 text-center text-xs text-slate-400">
                    Belum ada mutasi poin.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-700/70 rounded-2xl bg-[#0F172A] p-3">
                    {pointLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-100">
                            {log.description}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatTanggalWIB(log.createdAtIso, {
                              includeTime: true,
                            })}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-extrabold tabular-nums ${
                            log.points >= 0 ? "text-[#10B981]" : "text-[#F59E0B]"
                          }`}
                        >
                          {log.points >= 0 ? `+${log.points}` : log.points} Poin
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* Info Member & Konsep Promo di Bagian Bawah */}
        <section aria-label="Informasi Member dan Promo Helvix" className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white">
                Jemput dari Rumah (Madiun)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Cukup pilih layanan cuci satuan, tentukan lokasi &amp; jam jemput,
              kurir Helvix siap jemput ke rumah Anda.
            </p>
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#1E293B] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white">
                Tukar Poin Jadi Potongan Harga
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Kumpulkan poin tiap transaksi lunas (10 poin / Rp 1.000). Tukar
              hingga <strong>habiskan semua poin</strong> (1 Poin = Rp 5, mis.
              500 Poin = Rp 2.500) saat order dari rumah!
            </p>
          </div>

          <div className="rounded-2xl border border-sky-500/35 bg-[#1E293B] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <BadgePercent className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white">
                Paket Bundling &amp; Gratis Antar-Jemput
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Nikmati promo <strong>Cuci 3 Gratis 1 / Cuci 2 Diskon Rp 10.000</strong>,{" "}
              <strong>Combo Rider (1 Sepatu + 1 Helm Half Face = Rp 50.000)</strong>,
              serta <strong>Gratis Antar-Jemput minimal 2 item</strong> area Kota Madiun.
            </p>
          </div>

          <div className="rounded-2xl border border-purple-500/35 bg-[#1E293B] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-300" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white">
                Member Stamp (5x Gratis 1x) &amp; Senin–Rabu Hemat
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Setelah 5 item selesai dicuci, item ke-6{" "}
              <strong>GRATIS</strong> (layanan standar Rp 30.000). Masuk di hari
              Senin–Rabu pagi juga berkesempatan dapat{" "}
              <strong>Diskon Rp 5.000/item</strong>!
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
