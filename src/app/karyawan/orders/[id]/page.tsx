import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Truck,
} from "lucide-react";
import { KaryawanOrderDetailActions } from "@/components/karyawan/KaryawanOrderDetailActions";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { buildGoogleMapsPinUrl } from "@/lib/map";
import { buildTrackingTimeline } from "@/lib/orders";
import { KARYAWAN_RATE_PER_ITEM, calculateKaryawanSalary } from "@/lib/payroll";
import { getKaryawanOrderDetail } from "@/lib/queries";
import { getServerSession } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/url";
import {
  buildOrderReceiptMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function KaryawanOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/karyawan");
  }
  if (session.role !== "karyawan" && session.role !== "admin") {
    redirect("/member");
  }

  const { id } = await params;
  const [order, baseUrl] = await Promise.all([
    getKaryawanOrderDetail(id),
    getAppBaseUrl(),
  ]);

  if (!order) {
    notFound();
  }

  const statusMeta =
    ORDER_STATUS_META[order.status as OrderStatus] ?? ORDER_STATUS_META.diterima;
  const paymentMeta =
    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
    PAYMENT_STATUS_META.bayar_saat_ambil;
  const remaining = Math.max(0, order.total - order.paidAmount);
  const totalQty = order.items.reduce((sum, it) => sum + it.qty, 0);
  const salaryAmount = calculateKaryawanSalary(totalQty);
  const timeline = buildTrackingTimeline(order.status, order.statusLogs);
  const trackingUrl = buildTrackingUrl(baseUrl, order.trackToken);
  const customerWaUrl = buildWhatsAppUrl(
    order.customerPhone,
    `Halo Kak ${order.customerName} 👋 Saya kurir/tim Helvix untuk pesanan #${order.invoiceNo}. Apakah pesanan siap kami antar / jemput sekarang?\n\nLacak progres: ${trackingUrl}`
  );
  const receiptWaUrl = buildWhatsAppUrl(
    order.customerPhone,
    buildOrderReceiptMessage(order, trackingUrl)
  );

  const mapsUrl =
    order.pickupLat !== null && order.pickupLng !== null
      ? buildGoogleMapsPinUrl(order.pickupLat, order.pickupLng)
      : order.pickupAddress
        ? `https://maps.google.com/?q=${encodeURIComponent(
            `${order.pickupAddress}, Kota Madiun`
          )}`
        : null;

  const isClaimedByMe =
    order.assignedAdminId === session.userId || session.role === "admin";
  const isUnclaimed = order.assignedAdminId === null;

  return (
    <div className="min-h-screen bg-[#0F172A] px-4 py-5 pb-14 text-slate-50 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/karyawan"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-300 hover:bg-[#1E293B] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Dashboard Karyawan
          </Link>

          <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1.5 text-xs font-bold text-[#10B981]">
            Upah Order: {totalQty} item × {formatRupiah(KARYAWAN_RATE_PER_ITEM)}{" "}
            = {formatRupiah(salaryAmount)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Kolom Info Pelanggan, Pengantaran & Item */}
          <div className="space-y-4 lg:col-span-7">
            <section className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[#10B981]">
                    #{order.invoiceNo}
                  </p>
                  <h1 className="mt-0.5 text-lg font-extrabold text-white">
                    {order.customerName}
                  </h1>
                  <p className="inline-flex items-center gap-1 font-mono text-xs text-slate-300">
                    <Phone className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                    +{order.customerPhone}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#0F172A] p-3 text-xs">
                <div>
                  <p className="text-slate-400">Masuk</p>
                  <p className="mt-0.5 font-medium text-slate-100">
                    {formatTanggalWIB(order.createdAt, { includeTime: true })}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Estimasi Selesai</p>
                  <p className="mt-0.5 font-medium text-slate-100">
                    {order.estDoneAt
                      ? formatTanggalWIB(order.estDoneAt, {
                          includeDay: true,
                          includeTime: true,
                        })
                      : "Belum ditentukan"}
                  </p>
                </div>
              </div>

              {order.rackCode ? (
                <p className="text-xs text-slate-300">
                  Lokasi Rak:{" "}
                  <strong className="text-white">{order.rackCode}</strong>
                </p>
              ) : null}

              {order.payout ? (
                <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-2 text-xs text-emerald-100">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <span>
                    Gaji item ini sudah dibayar • Slip{" "}
                    <strong className="font-mono text-white">
                      {order.payout.slipNo}
                    </strong>
                  </span>
                </div>
              ) : null}

              {/* Info Lokasi Pickup / Antar & Google Maps */}
              {order.orderType === "pickup" || order.pickupAddress ? (
                <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3 text-xs text-sky-100 space-y-2">
                  <p className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                    Lokasi Penjemputan / Pengantaran
                  </p>
                  {order.pickupAddress ? (
                    <p>Alamat: {order.pickupAddress}</p>
                  ) : null}
                  {order.pickupSlot ? (
                    <p>Jadwal: {order.pickupSlot}</p>
                  ) : null}
                  {mapsUrl ? (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 sm:w-auto"
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      Buka Lokasi di Google Maps
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              ) : null}

              {order.notes ? (
                <div className="rounded-xl border border-slate-700 bg-[#0F172A] p-3 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Catatan: </span>
                  {order.notes}
                </div>
              ) : null}

              {/* Tombol WhatsApp & Tracking */}
              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                <a
                  href={customerWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat Pelanggan (WA Antar/Jemput)
                </a>
                <a
                  href={receiptWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#10B981]"
                >
                  <MessageCircle
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Kirim Nota WA
                </a>
              </div>
            </section>

            {/* Rincian Item & Pembayaran */}
            <section className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-3">
              <h2 className="text-sm font-bold text-white">Rincian Layanan</h2>
              <div className="divide-y divide-slate-700/70">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm"
                  >
                    <div>
                      <p className="font-medium text-white">
                        {item.qty}x {item.serviceName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatRupiah(item.unitPrice)} / item
                      </p>
                      {item.itemNote ? (
                        <p className="mt-0.5 text-xs text-slate-300">
                          {item.itemNote}
                        </p>
                      ) : null}
                    </div>
                    <p className="font-semibold text-white tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-slate-700 pt-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Total Tagihan</span>
                  <span className="text-base font-extrabold text-white tabular-nums">
                    {formatRupiah(order.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Status Pembayaran</span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${paymentMeta.badgeClass}`}
                  >
                    {paymentMeta.label}
                  </span>
                </div>
                {remaining > 0 ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Sisa Tagihan</span>
                    <span className="font-bold text-[#F59E0B] tabular-nums">
                      {formatRupiah(remaining)}
                    </span>
                  </div>
                ) : null}
                {order.payments.length > 0 ? (
                  <div className="space-y-1 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
                    {order.payments.map((pay) => (
                      <div key={pay.id} className="flex justify-between">
                        <span>
                          {PAYMENT_METHOD_META[pay.method as PaymentMethod]?.label ??
                            pay.method}{" "}
                          • {formatTanggalWIB(pay.paidAt, { includeTime: true })}
                        </span>
                        <span className="font-semibold text-slate-200 tabular-nums">
                          {formatRupiah(pay.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          {/* Kolom Aksi Karyawan & Timeline Progres */}
          <div className="space-y-4 lg:col-span-5">
            <KaryawanOrderDetailActions
              orderId={order.id}
              invoiceNo={order.invoiceNo}
              currentStatus={order.status}
              isClaimedByMe={isClaimedByMe}
              isUnclaimed={isUnclaimed}
              assignedName={order.assignedAdmin?.name ?? null}
              total={order.total}
              paidAmount={order.paidAmount}
            />

            <section className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-3">
              <h2 className="text-sm font-bold text-white">
                Timeline Progres Pesanan
              </h2>
              <ol className="space-y-2.5">
                {timeline.map((step) => (
                  <li key={step.status} className="flex items-start gap-2.5 text-xs">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        step.state === "completed"
                          ? "border-[#10B981] bg-[#10B981]/20 text-[#10B981]"
                          : step.state === "current"
                            ? "border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]"
                            : "border-slate-700 bg-[#0F172A] text-slate-500"
                      }`}
                    >
                      {step.state === "completed" ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p
                        className={`font-semibold ${
                          step.state === "upcoming"
                            ? "text-slate-400"
                            : "text-white"
                        }`}
                      >
                        {step.title}
                      </p>
                      {step.changedAt ? (
                        <p className="text-[11px] text-slate-400">
                          {formatTanggalWIB(step.changedAt, {
                            includeTime: true,
                          })}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
