import { MapPin, Phone } from "lucide-react";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import {
  HELVIX_BRAND,
  PAYMENT_STATUS_META,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { POINT_RUPIAH_VALUE } from "@/lib/loyalty";

export interface ReceiptOrderItem {
  id: string;
  serviceName: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
  itemNote?: string | null;
}

export interface ReceiptOrderData {
  invoiceNo: string;
  customerName: string;
  createdAt: Date | string;
  total: number;
  paidAmount: number;
  paymentStatus: string;
  orderType?: string | null;
  pickupArea?: string | null;
  pointsRedeemed?: number;
  notes?: string | null;
  items: ReceiptOrderItem[];
}

interface OrderReceiptCardProps {
  order: ReceiptOrderData;
  trackingUrl: string;
}

function ReceiptSawtoothEdge({ flip = false }: { flip?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`h-3 w-full overflow-hidden ${flip ? "rotate-180" : ""}`}
      style={{
        backgroundImage:
          "linear-gradient(135deg, #ffffff 50%, transparent 50%), linear-gradient(225deg, #ffffff 50%, transparent 50%)",
        backgroundPosition: "bottom left",
        backgroundSize: "14px 14px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

/**
 * Digital & printable Struk Pemesanan Helvix modeled after the thermal receipt layout.
 */
export function OrderReceiptCard({
  order,
  trackingUrl,
}: OrderReceiptCardProps) {
  const createdDate =
    order.createdAt instanceof Date
      ? order.createdAt
      : new Date(order.createdAt);
  const formattedDate = formatTanggalWIB(createdDate, { includeTime: false });
  const paymentMeta =
    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
    PAYMENT_STATUS_META.bayar_saat_ambil;
  const remaining = Math.max(0, order.total - order.paidAmount);
  const pointsDiscount =
    order.pointsRedeemed && order.pointsRedeemed > 0
      ? order.pointsRedeemed * POINT_RUPIAH_VALUE
      : 0;

  return (
    <article
      aria-label={`Struk Pemesanan ${order.invoiceNo}`}
      className="mx-auto w-full max-w-[420px] select-text text-slate-900 drop-shadow-2xl print:max-w-none print:drop-shadow-none"
    >
      <ReceiptSawtoothEdge flip />

      <div className="bg-white px-5 py-5 sm:px-7 sm:py-6 space-y-4">
        {/* Header Logo + Shoe Icon */}
        <header className="flex flex-col items-center text-center">
          <svg
            width="64"
            height="36"
            viewBox="0 0 64 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="mb-1 text-slate-900"
          >
            {/* Minimalist Shoe Outline */}
            <path
              d="M9 28.5H43C45.5 28.5 47 27.1 47 25.1C47 23.6 45.8 22.4 43.9 21.8L34.5 19L27.8 11.5C26.9 10.5 25.4 10.6 24.4 11.4C22.2 13.1 19.6 13.8 16.5 12.2C14.7 11.3 13 12 12 13.8L8.4 20.6C7.3 22.8 7.1 25.4 7.7 27.3C7.9 28 8.4 28.5 9 28.5Z"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 25H46.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M27.5 15.5L31.5 15M29.8 18L33.5 17.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Sparkles */}
            <path
              d="M47 4.5L48.1 7.6L51.2 8.7L48.1 9.8L47 12.9L45.9 9.8L42.8 8.7L45.9 7.6L47 4.5Z"
              fill="currentColor"
            />
            <path
              d="M55 11.5L55.7 13.3L57.5 14L55.7 14.7L55 16.5L54.3 14.7L52.5 14L54.3 13.3L55 11.5Z"
              fill="currentColor"
            />
          </svg>

          <div className="flex items-start justify-center gap-0.5 leading-none">
            <span className="text-3xl font-black italic tracking-tight text-slate-950 sm:text-4xl">
              {HELVIX_BRAND.name}
            </span>
            <span className="mt-0.5 text-xs font-bold text-slate-900">®</span>
          </div>

          <p className="mt-1 text-xs font-bold tracking-[0.28em] text-slate-900">
            SHOE CLEANING
          </p>

          <p className="mt-1.5 text-[10px] font-semibold tracking-[0.18em] text-slate-600">
            •&nbsp;&nbsp;CLEAN&nbsp;&nbsp;|&nbsp;&nbsp;CARE&nbsp;&nbsp;|&nbsp;&nbsp;REFRESH&nbsp;&nbsp;•
          </p>
        </header>

        <hr className="border-0 border-t border-dashed border-slate-400" />

        {/* Judul Struk & Metadata Order */}
        <section className="space-y-3">
          <h2 className="text-center text-base font-black tracking-wide text-slate-950">
            STRUK PEMESANAN
          </h2>

          <dl className="grid grid-cols-[88px_10px_1fr] gap-y-1 text-xs text-slate-800 sm:text-[13px]">
            <dt className="font-medium text-slate-600">Customer</dt>
            <dd className="text-slate-600">:</dd>
            <dd className="font-bold text-slate-950 break-words">
              {order.customerName}
            </dd>

            <dt className="font-medium text-slate-600">Tanggal</dt>
            <dd className="text-slate-600">:</dd>
            <dd className="font-medium text-slate-900">{formattedDate}</dd>

            <dt className="font-medium text-slate-600">No. Order</dt>
            <dd className="text-slate-600">:</dd>
            <dd className="font-mono font-semibold text-slate-900">
              {order.invoiceNo}
            </dd>

            {order.orderType === "pickup" ? (
              <>
                <dt className="font-medium text-slate-600">Layanan</dt>
                <dd className="text-slate-600">:</dd>
                <dd className="font-semibold text-slate-900">
                  Pickup Rumah{order.pickupArea ? ` (${order.pickupArea})` : ""}
                </dd>
              </>
            ) : null}
          </dl>
        </section>

        {/* Tabel Rincian Layanan */}
        <section>
          <table className="w-full border-collapse text-left text-xs text-slate-900">
            <thead>
              <tr className="bg-slate-200/90 text-[11px] font-bold text-slate-900">
                <th className="rounded-l-lg py-2 pl-2.5 pr-1">No.</th>
                <th className="py-2 px-1">Rincian Layanan</th>
                <th className="py-2 px-1 text-center">Qty</th>
                <th className="py-2 px-1 text-right">Harga</th>
                <th className="rounded-r-lg py-2 pl-1 pr-2.5 text-right">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {order.items.map((item, idx) => (
                <tr key={item.id} className="align-top">
                  <td className="py-2.5 pl-2.5 pr-1 font-medium text-slate-700 tabular-nums">
                    {idx + 1}.
                  </td>
                  <td className="py-2.5 px-1">
                    <p className="font-bold text-slate-950 leading-snug">
                      {item.serviceName}
                    </p>
                    {item.itemNote ? (
                      <p className="text-[11px] italic text-slate-600 leading-snug">
                        ({item.itemNote})
                      </p>
                    ) : null}
                  </td>
                  <td className="py-2.5 px-1 text-center font-medium text-slate-800 tabular-nums">
                    {item.qty}
                  </td>
                  <td className="py-2.5 px-1 text-right font-medium text-slate-800 tabular-nums whitespace-nowrap">
                    {formatRupiah(item.unitPrice)}
                  </td>
                  <td className="py-2.5 pl-1 pr-2.5 text-right font-semibold text-slate-950 tabular-nums whitespace-nowrap">
                    {formatRupiah(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pointsDiscount > 0 ? (
            <div className="mt-2 flex items-center justify-between border-t border-dashed border-slate-300 pt-2 text-[11px] font-medium text-emerald-700">
              <span>Potongan Tukar {order.pointsRedeemed} Poin Member</span>
              <span className="font-bold tabular-nums">
                -{formatRupiah(pointsDiscount)}
              </span>
            </div>
          ) : null}
        </section>

        {/* Bar Total Pembayaran */}
        <section className="space-y-2 border-t border-slate-200 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-200/85 pl-3.5 pr-1.5 py-1.5">
            <span className="text-xs font-extrabold tracking-wide text-slate-900 sm:text-sm">
              TOTAL PEMBAYARAN
            </span>
            <span className="rounded-lg bg-slate-950 px-3.5 py-1.5 text-base font-black text-white tabular-nums sm:text-lg">
              {formatRupiah(order.total)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
            <span>
              Status: <strong className="text-slate-900">{paymentMeta.label}</strong>
            </span>
            {order.paymentStatus === "dp" && remaining > 0 ? (
              <span className="font-semibold text-amber-700 tabular-nums">
                DP {formatRupiah(order.paidAmount)} • Sisa{" "}
                {formatRupiah(remaining)}
              </span>
            ) : remaining > 0 ? (
              <span className="font-semibold text-amber-700 tabular-nums">
                Tagihan {formatRupiah(remaining)} saat ambil/antar
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">
                Sudah Lunas
              </span>
            )}
          </div>
        </section>

        {/* Ucapan Terima Kasih */}
        <p className="pt-1 text-center text-xs italic leading-relaxed text-slate-700">
          Terima kasih telah mempercayakan perawatan sepatu, tas, topi &amp; helm
          Anda kepada Helvix!
        </p>

        <hr className="border-0 border-t border-dashed border-slate-400" />

        {/* Footer QR Code & Kontak Outlet */}
        <footer className="flex items-center justify-center gap-4 pt-1">
          <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-1">
            <QrCodeSvg
              value={trackingUrl}
              size={84}
              label={`QR Tracking Nota ${order.invoiceNo}`}
            />
          </div>

          <div
            aria-hidden="true"
            className="h-20 w-px shrink-0 bg-slate-400"
          />

          <div className="space-y-1.5 text-xs text-slate-800">
            <p className="flex items-center gap-2 font-medium">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0 text-slate-900"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
              </svg>
              <span>@helvix.id</span>
            </p>
            <p className="flex items-center gap-2 font-bold tabular-nums">
              <Phone className="h-3.5 w-3.5 shrink-0 text-slate-900" aria-hidden="true" />
              <span>{HELVIX_BRAND.adminWaDisplay}</span>
            </p>
            <p className="flex items-start gap-2 font-medium leading-tight">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-900" aria-hidden="true" />
              <span>Madiun, Jawa Timur</span>
            </p>
          </div>
        </footer>
      </div>

      <ReceiptSawtoothEdge />
    </article>
  );
}
