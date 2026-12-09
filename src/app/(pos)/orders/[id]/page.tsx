import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Printer,
} from "lucide-react";
import { CopyTrackingLinkButton } from "@/components/CopyTrackingLinkButton";
import { OrderDetailActions } from "@/components/OrderDetailActions";
import { ReceiptModalButton } from "@/components/ReceiptModalButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB, toWibDateTimeInputValue } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { buildGoogleMapsPinUrl } from "@/lib/map";
import { getStaleReadyInfo } from "@/lib/orders";
import { getOrderDetailById } from "@/lib/queries";
import { getAppBaseUrl } from "@/lib/url";
import {
  buildOrderReceiptMessage,
  buildPickupReminderMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  const { id } = await params;
  const { baru } = await searchParams;
  const [order, baseUrl] = await Promise.all([
    getOrderDetailById(id),
    getAppBaseUrl(),
  ]);

  if (!order) {
    notFound();
  }

  const trackingUrl = buildTrackingUrl(baseUrl, order.trackToken);
  const receiptMessage = buildOrderReceiptMessage(order, trackingUrl);
  const receiptWaUrl = buildWhatsAppUrl(order.customerPhone, receiptMessage);
  const stale = getStaleReadyInfo(
    order.status,
    order.statusLogs,
    order.createdAt
  );
  const reminderWaUrl = buildWhatsAppUrl(
    order.customerPhone,
    buildPickupReminderMessage(order, stale.daysReady, trackingUrl)
  );

  const statusMeta =
    ORDER_STATUS_META[order.status as OrderStatus] ??
    ORDER_STATUS_META.diterima;
  const paymentMeta =
    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
    PAYMENT_STATUS_META.bayar_saat_ambil;
  const remaining = Math.max(0, order.total - order.paidAmount);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/orders"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-300 hover:bg-[#1E293B] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Order
        </Link>
        <Link
          href="/baru"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-700 bg-[#1E293B] px-3 text-xs font-semibold text-slate-200 hover:border-slate-500"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Order Baru
        </Link>
      </div>

      {baru === "1" ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-[#10B981]/50 bg-[#10B981]/15 p-4 text-sm text-emerald-200 md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold text-white">Order berhasil disimpan!</p>
              <p className="text-xs text-emerald-200/90">
                Nota #{order.invoiceNo} siap dikirim ke WhatsApp pelanggan.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
            <ReceiptModalButton
              order={order}
              trackingUrl={trackingUrl}
              label="Lihat / Cetak Nota"
              variant="outline"
              className="w-full sm:w-auto"
            />
            <WhatsAppButton
              href={receiptWaUrl}
              label="Kirim Nota WA Sekarang"
              className="w-full sm:w-auto"
            />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          {stale.isStale ? (
            <div
              role="alert"
              className="space-y-2.5 rounded-2xl border border-[#F59E0B]/50 bg-[#F59E0B]/15 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-amber-200">
                    Order Mengendap ({stale.daysReady} Hari di Rak)
                  </p>
                  <p className="text-xs text-amber-100/85">
                    Sudah berstatus Siap Diambil / Siap Diantar sejak{" "}
                    {formatTanggalWIB(stale.readySince, { includeTime: true })}.
                  </p>
                </div>
              </div>
              <WhatsAppButton
                href={reminderWaUrl}
                label="Ingatkan via WA"
                variant="warning"
                className="w-full"
              />
            </div>
          ) : null}

          <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-xs font-semibold text-[#10B981]">
              #{order.invoiceNo}
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-white">
              {order.customerName}
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              {order.customerPhone}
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
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <span>
              Lokasi Rak:{" "}
              <strong className="text-white">{order.rackCode}</strong>
            </span>
          </div>
        ) : null}

        {order.assignedAdmin ? (
          <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-xs text-emerald-100">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span>
              Dikerjakan oleh karyawan:{" "}
              <strong className="text-white">{order.assignedAdmin.name}</strong>
            </span>
          </div>
        ) : null}

        {order.orderType === "pickup" ? (
          <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3 text-xs text-sky-100 space-y-2">
            <p className="font-bold text-sky-300">
              Order Pickup dari Rumah
            </p>
            {order.pickupAddress ? <p>Alamat: {order.pickupAddress}</p> : null}
            {order.pickupSlot ? <p>Jadwal Jemput: {order.pickupSlot}</p> : null}
            {order.pickupLat !== null && order.pickupLng !== null ? (
              <a
                href={buildGoogleMapsPinUrl(order.pickupLat, order.pickupLng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 sm:w-auto"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Buka Lokasi di Google Maps ({order.pickupLat.toFixed(5)},{" "}
                {order.pickupLng.toFixed(5)})
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : order.pickupAddress ? (
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(
                  `${order.pickupAddress}, Kota Madiun`
                )}`}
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
          <div className="rounded-xl border border-slate-700/70 bg-[#0F172A] p-3 text-xs text-slate-300">
            <span className="font-semibold text-slate-400">Catatan: </span>
            {order.notes}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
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
          {order.paidAmount > 0 ? (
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

        {order.payments.length > 0 ? (
          <div className="border-t border-slate-700/70 pt-3 space-y-1.5">
            <p className="text-xs font-semibold text-slate-400">
              Riwayat Pembayaran
            </p>
            {order.payments.map((payment) => {
              const methodMeta =
                PAYMENT_METHOD_META[payment.method as PaymentMethod];
              return (
                <div
                  key={payment.id}
                  className="flex items-center justify-between text-xs text-slate-300"
                >
                  <span>
                    {methodMeta?.label ?? payment.method} •{" "}
                    {formatTanggalWIB(payment.paidAt, { includeTime: true })}
                  </span>
                  <span className="font-semibold text-white tabular-nums">
                    {formatRupiah(payment.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>
      </div>

      <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
        {/* Aksi Status & Pelunasan */}
        <OrderDetailActions
          orderId={order.id}
          currentStatus={order.status}
          total={order.total}
          paidAmount={order.paidAmount}
          initialRackCode={order.rackCode}
          initialNotes={order.notes}
          initialEstDoneAtInput={
            order.estDoneAt ? toWibDateTimeInputValue(order.estDoneAt) : ""
          }
        />

        {/* Nota & Link Tracking */}
        <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
          <h2 className="text-sm font-bold text-white">
            Nota &amp; Tracking Pelanggan
          </h2>
          <WhatsAppButton
            href={receiptWaUrl}
            label="Kirim Nota WA"
            variant={baru === "1" ? "outline" : "primary"}
            className="w-full"
          />
          <div className="grid grid-cols-2 gap-2">
            <ReceiptModalButton
              order={order}
              trackingUrl={trackingUrl}
              label="Struk Nota"
              className="w-full"
            />
            <Link
              href={`/orders/${order.id}/nota`}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#10B981] hover:text-white"
            >
              <Printer
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              Halaman Cetak
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <CopyTrackingLinkButton trackingUrl={trackingUrl} />
            <Link
              href={`/track/${order.trackToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
            >
              <ExternalLink
                className="h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              Buka Tracking
            </Link>
          </div>
        </section>

        {/* Riwayat Status */}
        <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-white">Riwayat Status</h2>
          </div>
          <ol className="space-y-2.5">
            {order.statusLogs.map((log) => {
              const logMeta =
                ORDER_STATUS_META[log.status as OrderStatus] ??
                ORDER_STATUS_META.diterima;
              return (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-slate-100">
                    {logMeta.trackingLabel}
                  </span>
                  <span className="text-slate-400">
                    {formatTanggalWIB(log.changedAt, {
                      includeDay: true,
                      includeTime: true,
                    })}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
      </div>
    </div>
  );
}
