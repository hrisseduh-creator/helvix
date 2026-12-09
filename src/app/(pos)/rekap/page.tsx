import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  Building2,
  ClipboardCheck,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import {
  RekapFilterBar,
  type RekapMode,
} from "@/components/RekapFilterBar";
import { RekapKaryawanSection } from "@/components/RekapKaryawanSection";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/constants";
import {
  formatBulanTahunWIB,
  formatJamWIB,
  formatTanggalWIB,
  getWibDateKey,
  getWibDayRangeUtc,
  getWibMonthKey,
  getWibMonthRangeUtc,
} from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { KARYAWAN_RATE_PER_ITEM } from "@/lib/payroll";
import { getKaryawanPayrollData, getRekapPeriodData } from "@/lib/queries";
import { summarizePaymentsByMethod } from "@/lib/rekap";
import { getAppBaseUrl } from "@/lib/url";
import {
  buildPaymentBillMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

function resolveValidDateKey(input: string | undefined, fallback: string): string {
  if (input && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const parsed = new Date(`${input}T00:00:00.000+07:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return input;
    }
  }
  return fallback;
}

function resolveValidMonthKey(
  input: string | undefined,
  fallback: string
): string {
  if (input && /^\d{4}-\d{2}$/.test(input)) {
    const [y, m] = input.split("-").map(Number);
    if (y >= 2000 && m >= 1 && m <= 12) {
      return input;
    }
  }
  return fallback;
}

export default async function RekapPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    tanggal?: string;
    bulan?: string;
  }>;
}) {
  const params = await searchParams;
  const now = new Date();
  const todayKey = getWibDateKey(now);
  const currentMonthKey = getWibMonthKey(now);

  const mode: RekapMode = params.mode === "bulanan" ? "bulanan" : "harian";
  const dateKey = resolveValidDateKey(params.tanggal, todayKey);
  const monthKey = resolveValidMonthKey(params.bulan, currentMonthKey);

  const range =
    mode === "bulanan"
      ? getWibMonthRangeUtc(monthKey)
      : getWibDayRangeUtc(dateKey);

  const [data, payroll, baseUrl] = await Promise.all([
    getRekapPeriodData(range),
    getKaryawanPayrollData(range),
    getAppBaseUrl(),
  ]);

  const methodTotals = summarizePaymentsByMethod(data.payments);
  const totalUnpaidAmount = data.unpaidOrders.reduce(
    (sum, order) => sum + Math.max(0, order.total - order.paidAmount),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-bold text-white md:text-xl">
            Rekap Keuangan
          </h1>
          <p className="text-xs text-slate-400">
            {mode === "harian"
              ? `Ringkasan transaksi tanggal ${formatTanggalWIB(range.start)}`
              : `Ringkasan transaksi bulan ${formatBulanTahunWIB(monthKey)}`}
          </p>
        </div>

        <RekapFilterBar mode={mode} dateKey={dateKey} monthKey={monthKey} />
      </div>

      {/* Total Uang Masuk & Statistik */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="liquid-glass rounded-[24px] p-4 space-y-3 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-white">Uang Masuk</h2>
          </div>
          <span className="text-lg font-extrabold text-[#10B981] tabular-nums">
            {formatRupiah(methodTotals.totalIncome)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-0 rounded-xl border border-slate-700/70 bg-[#0F172A] p-2.5">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Banknote className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
              <span>Tunai</span>
            </div>
            <p className="mt-1 truncate text-[11px] sm:text-xs font-bold text-white tabular-nums">
              {formatRupiah(methodTotals.tunai)}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-slate-700/70 bg-[#0F172A] p-2.5">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <QrCode className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
              <span>QRIS</span>
            </div>
            <p className="mt-1 truncate text-[11px] sm:text-xs font-bold text-white tabular-nums">
              {formatRupiah(methodTotals.qris)}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-slate-700/70 bg-[#0F172A] p-2.5">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
              <span>Transfer</span>
            </div>
            <p className="mt-1 truncate text-[11px] sm:text-xs font-bold text-white tabular-nums">
              {formatRupiah(methodTotals.transfer)}
            </p>
          </div>
        </div>
      </section>

      {/* Statistik Order & Item */}
      <section className="grid grid-cols-2 gap-3 lg:col-span-5">
        <div className="liquid-glass rounded-[24px] p-3.5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <ClipboardCheck
              className="h-4 w-4 text-[#10B981]"
              aria-hidden="true"
            />
            <span>Order Masuk</span>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-white tabular-nums">
            {data.orderCount}
          </p>
        </div>

        <div className="liquid-glass rounded-[24px] p-3.5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <ShoppingBag
              className="h-4 w-4 text-[#10B981]"
              aria-hidden="true"
            />
            <span>Total Item Dicuci</span>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-white tabular-nums">
            {data.totalItemsCleaned}
          </p>
        </div>
      </section>
      </div>

      {/* Rekap Gaji Karyawan (Rp 15.000 / item) */}
      <RekapKaryawanSection
        ratePerItem={KARYAWAN_RATE_PER_ITEM}
        periodLabel={
          mode === "harian"
            ? formatTanggalWIB(range.start, { includeTime: false })
            : formatBulanTahunWIB(monthKey)
        }
        employees={payroll.employees}
        slips={payroll.slips}
        totalPeriodItems={payroll.totalPeriodItems}
        totalPeriodSalary={payroll.totalPeriodSalary}
        totalUnpaidItems={payroll.totalUnpaidItems}
        totalUnpaidSalary={payroll.totalUnpaidSalary}
        totalAllTimeItems={payroll.totalAllTimeItems}
        totalAllTimeSalary={payroll.totalAllTimeSalary}
      />

      {/* Daftar Pembayaran & Belum Lunas */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
      <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ReceiptText
              className="h-4 w-4 text-[#10B981]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-bold text-white">
              {mode === "harian"
                ? "Daftar Pembayaran Hari Ini"
                : "Daftar Pembayaran Bulan Ini"}
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {data.payments.length} transaksi
          </span>
        </div>

        {data.payments.length === 0 ? (
          <p className="rounded-xl bg-[#0F172A] p-3.5 text-center text-xs text-slate-400">
            Belum ada pembayaran masuk pada periode ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-700/70">
            {data.payments.map((payment) => {
              const methodLabel =
                PAYMENT_METHOD_META[payment.method as PaymentMethod]?.label ??
                payment.method;
              return (
                <Link
                  key={payment.id}
                  href={`/orders/${payment.order.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-90"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {payment.order.customerName}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="font-mono text-[#10B981]">
                        #{payment.order.invoiceNo}
                      </span>{" "}
                      •{" "}
                      {mode === "harian"
                        ? formatJamWIB(payment.paidAt)
                        : formatTanggalWIB(payment.paidAt, {
                            includeTime: true,
                          })}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-white tabular-nums">
                      {formatRupiah(payment.amount)}
                    </p>
                    <span className="inline-block rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-300">
                      {methodLabel}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Daftar Belum Lunas + Tagih via WA */}
      <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#1E293B] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle
              className="h-4 w-4 text-[#F59E0B]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-bold text-white">
              Daftar Belum Lunas ({data.unpaidOrders.length})
            </h2>
          </div>
          <span className="text-xs font-bold text-[#F59E0B] tabular-nums">
            {formatRupiah(totalUnpaidAmount)}
          </span>
        </div>

        {data.unpaidOrders.length === 0 ? (
          <p className="rounded-xl bg-[#0F172A] p-3.5 text-center text-xs text-slate-400">
            Semua order sudah lunas.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.unpaidOrders.map((order) => {
              const remaining = Math.max(0, order.total - order.paidAmount);
              const paymentMeta =
                PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
                PAYMENT_STATUS_META.bayar_saat_ambil;
              const statusMeta =
                ORDER_STATUS_META[order.status as OrderStatus] ??
                ORDER_STATUS_META.diterima;
              const trackingUrl = buildTrackingUrl(baseUrl, order.trackToken);
              const billWaUrl = buildWhatsAppUrl(
                order.customerPhone,
                buildPaymentBillMessage(order, trackingUrl)
              );

              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-700/80 bg-[#0F172A] p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <p className="truncate text-sm font-bold text-white">
                        {order.customerName}
                      </p>
                      <p className="text-xs text-slate-400">
                        <span className="font-mono text-[#10B981]">
                          #{order.invoiceNo}
                        </span>{" "}
                        • {statusMeta.label}
                      </p>
                    </Link>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${paymentMeta.badgeClass}`}
                    >
                      {paymentMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="text-slate-400">
                      Total {formatRupiah(order.total)}
                      {order.paidAmount > 0
                        ? ` • DP ${formatRupiah(order.paidAmount)}`
                        : ""}
                    </div>
                    <div className="font-bold text-[#F59E0B] tabular-nums">
                      Sisa {formatRupiah(remaining)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                    >
                      Detail / Lunasi
                    </Link>
                    <WhatsAppButton
                      href={billWaUrl}
                      label="Tagih"
                      variant="warning"
                      className="w-full text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
