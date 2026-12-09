import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Clock, MapPin, ReceiptText } from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { ReceiptModalButton } from "@/components/ReceiptModalButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  HELVIX_BRAND,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { buildTrackingTimeline } from "@/lib/orders";
import { getPublicOrderByToken } from "@/lib/queries";
import { getAppBaseUrl } from "@/lib/url";
import {
  buildCustomerChatAdminMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const order = await getPublicOrderByToken(token);
  if (!order) {
    return {
      title: "Nota Tidak Ditemukan",
    };
  }
  return {
    title: `Tracking #${order.invoiceNo}`,
    description: `Pantau status cucian Helvix untuk nota #${order.invoiceNo}.`,
  };
}

export default async function PublicTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ nota?: string }>;
}) {
  const [{ token }, { nota }, baseUrl] = await Promise.all([
    params,
    searchParams,
    getAppBaseUrl(),
  ]);
  const order = await getPublicOrderByToken(token);

  if (!order) {
    notFound();
  }

  const trackingUrl = buildTrackingUrl(baseUrl, token);
  const firstName = order.customerName.split(" ")[0] || "Pelanggan";

  const timeline = buildTrackingTimeline(order.status, order.statusLogs);
  const statusMeta =
    ORDER_STATUS_META[order.status as OrderStatus] ??
    ORDER_STATUS_META.diterima;
  const paymentMeta =
    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
    PAYMENT_STATUS_META.bayar_saat_ambil;
  const remaining = Math.max(0, order.total - order.paidAmount);

  const chatAdminWaUrl = buildWhatsAppUrl(
    HELVIX_BRAND.adminWaNumber,
    buildCustomerChatAdminMessage(order.invoiceNo)
  );

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-50">
      <header className="border-b border-slate-800 bg-[#0F172A]/95">
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2 px-4 py-3.5 md:max-w-5xl md:flex-row md:justify-between md:px-6">
          <div className="flex items-center gap-3">
            <HelvixLogo size={38} />
            <div>
              <p className="text-base font-extrabold tracking-wider text-white">
                {HELVIX_BRAND.name}
              </p>
              <p className="text-[11px] font-medium text-[#10B981]">
                {HELVIX_BRAND.tagline}
              </p>
            </div>
          </div>

          <span className="rounded-full border border-slate-700 bg-[#1E293B] px-3 py-1 text-[11px] font-semibold text-slate-300">
            Status Cucian Real-Time
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-5 pb-10 md:max-w-5xl md:px-6 md:py-7">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start">
          {/* Kolom Kiri (Web): Ringkasan Nota + Timeline */}
          <div className="space-y-4 md:col-span-7">
            <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-mono text-xs font-semibold text-[#10B981]">
                      Nota #{order.invoiceNo}
                    </p>
                    {order.orderType === "pickup" ? (
                      <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                        Pickup{order.pickupArea ? ` • ${order.pickupArea}` : ""}
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-0.5 text-lg font-bold text-white">
                    {order.customerName}
                  </h1>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.trackingLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#0F172A] p-3 text-xs">
                <div>
                  <p className="text-slate-400">Tanggal Masuk</p>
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
                      : "Akan diinformasikan"}
                  </p>
                </div>
              </div>
            </section>

            {/* Timeline Vertikal 5 Tahap */}
            <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-white">
                  Progres Perawatan
                </h2>
              </div>

              <ol className="space-y-0">
                {timeline.map((step, index) => {
                  const isLast = index === timeline.length - 1;
                  const isDone = step.state === "completed";
                  const isCurrent = step.state === "current";

                  return (
                    <li
                      key={step.status}
                      className="relative flex gap-3 pb-5 last:pb-0"
                    >
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${
                            isDone ? "bg-[#10B981]" : "bg-slate-700"
                          }`}
                        />
                      ) : null}

                      <span
                        aria-hidden="true"
                        className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                          isDone
                            ? "border-[#10B981] bg-[#10B981] text-slate-950"
                            : isCurrent
                              ? "border-[#10B981] bg-[#10B981]/20 text-[#10B981] ring-4 ring-[#10B981]/15"
                              : "border-slate-600 bg-[#0F172A] text-slate-500"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        ) : (
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isCurrent ? "bg-[#10B981]" : "bg-slate-600"
                            }`}
                          />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p
                            className={`text-sm font-bold ${
                              isDone || isCurrent
                                ? "text-white"
                                : "text-slate-400"
                            }`}
                          >
                            {step.title}
                          </p>
                          {step.changedAt ? (
                            <span className="text-[11px] font-medium text-[#10B981]">
                              {formatTanggalWIB(step.changedAt, {
                                includeDay: true,
                                includeTime: true,
                              })}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              Menunggu
                            </span>
                          )}
                        </div>
                        <p
                          className={`mt-0.5 text-xs ${
                            isDone || isCurrent
                              ? "text-slate-300"
                              : "text-slate-500"
                          }`}
                        >
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* Kolom Kanan (Web): Rincian Item & Pembayaran + Bantuan */}
          <div className="space-y-4 md:col-span-5">
            <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ReceiptText
                  className="h-4 w-4 text-[#10B981]"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold text-white">Rincian Item</h2>
              </div>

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
                      {item.itemNote ? (
                        <p className="text-xs text-slate-400">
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

              {order.notes ? (
                <div className="rounded-xl border border-slate-700/70 bg-[#0F172A] p-3 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Catatan: </span>
                  {order.notes}
                </div>
              ) : null}

              <div className="border-t border-slate-700 pt-3 space-y-1.5 text-sm">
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
                {order.paidAmount > 0 && remaining > 0 ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Sudah Dibayar</span>
                    <span className="font-semibold text-emerald-300 tabular-nums">
                      {formatRupiah(order.paidAmount)}
                    </span>
                  </div>
                ) : null}
                {remaining > 0 ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Sisa Tagihan</span>
                    <span className="font-bold text-[#F59E0B] tabular-nums">
                      {formatRupiah(remaining)}
                    </span>
                  </div>
                ) : null}
              </div>

              <ReceiptModalButton
                order={{
                  ...order,
                  customerName: firstName,
                }}
                trackingUrl={trackingUrl}
                label="Lihat & Cetak Struk Nota"
                variant="outline"
                className="w-full"
                defaultOpen={nota === "1"}
              />
            </section>

            {/* Bantuan & Alamat Outlet */}
            <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
              <WhatsAppButton
                href={chatAdminWaUrl}
                label="Chat Admin Helvix"
                className="w-full"
              />
              <div className="flex items-start gap-2 text-xs text-slate-400">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]"
                  aria-hidden="true"
                />
                <span>
                  {HELVIX_BRAND.address} • WA Admin{" "}
                  {HELVIX_BRAND.adminWaDisplay}
                </span>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
