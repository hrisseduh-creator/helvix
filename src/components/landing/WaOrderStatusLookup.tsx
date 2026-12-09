"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
  Phone,
  ReceiptText,
  Search,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { getOrderProgressStep } from "@/lib/orders";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";

interface LookupOrderResult {
  invoiceNo: string;
  trackToken: string;
  firstName: string;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  total: number;
  paidAmount: number;
  orderType: string;
  pickupArea: string | null;
  estDoneAtIso: string | null;
  createdAtIso: string;
  itemsSummary: string;
}

interface WaOrderStatusLookupProps {
  embedded?: boolean;
}

export function WaOrderStatusLookup({
  embedded = false,
}: WaOrderStatusLookupProps = {}) {
  const [mode, setMode] = useState<"phone" | "token">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<LookupOrderResult[] | null>(null);

  const normalizedPhone = normalizePhone(phoneInput);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setResults(null);

    if (mode === "phone") {
      if (!isValidWhatsAppPhone(normalizedPhone)) {
        setErrorMsg(
          "Format nomor WA belum valid. Contoh format yang benar: 081245631235"
        );
        return;
      }
    } else if (!tokenInput.trim()) {
      setErrorMsg("Masukkan token atau link tracking dari nota WhatsApp.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/track/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "phone"
            ? { phone: normalizedPhone }
            : { token: tokenInput.trim() }
        ),
      });
      const data = (await response.json()) as {
        error?: string;
        orders?: LookupOrderResult[];
      };

      if (!response.ok || !data.orders) {
        setErrorMsg(data.error ?? "Pesanan tidak ditemukan.");
        setLoading(false);
        return;
      }

      setResults(data.orders);
      setLoading(false);
    } catch {
      setErrorMsg("Gagal terhubung ke server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  const outerClass = embedded
    ? "scroll-mt-24"
    : "scroll-mt-24 py-12 md:py-16";
  const innerClass = embedded
    ? "space-y-4"
    : "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6";

  return (
    <section id="cek-status" className={outerClass}>
      <div className={innerClass}>
        <div
          className={
            embedded
              ? "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
              : "flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
          }
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#10B981]">
              Cek Status Pesanan Real-Time
            </p>
            <h2
              className={
                embedded
                  ? "mt-1 text-xl font-extrabold text-white sm:text-2xl"
                  : "mt-1 text-2xl font-extrabold text-white sm:text-3xl"
              }
            >
              Lacak Cucian Pakai Nomor WhatsApp
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Masukkan nomor WA saat order (format:{" "}
              <span className="font-mono font-bold text-[#10B981]">
                081245631235 (contoh)
              </span>
              ) untuk lihat progres pencucian &amp; nota.
            </p>
          </div>

          <div className="liquid-glass inline-flex shrink-0 gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => {
                setMode("phone");
                setErrorMsg(null);
              }}
              className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                mode === "phone"
                  ? "liquid-btn-primary text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Pakai No. WA
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("token");
                setErrorMsg(null);
              }}
              className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                mode === "token"
                  ? "liquid-btn-violet text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Token Nota
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="liquid-glass-prism rounded-[28px] p-4 shadow-2xl sm:p-6 space-y-4"
          noValidate
        >
          {mode === "phone" ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="lookupWaPhone"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-200"
                >
                  <Phone
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Nomor WhatsApp Pelanggan — Format: 081245631235 (contoh)
                </label>
                <input
                  id="lookupWaPhone"
                  type="tel"
                  inputMode="tel"
                  placeholder="081245631235 (contoh)"
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="liquid-input min-h-[48px] w-full rounded-full px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {phoneInput.trim() ? (
                    <>
                      Normalisasi otomatis:{" "}
                      <span className="font-mono text-[#10B981]">
                        {normalizedPhone}
                      </span>
                    </>
                  ) : (
                    "Contoh: 081245631235 (otomatis dinormalisasi ke 628...)"
                  )}
                </p>
              </div>

              <div className="sm:pt-[22px] sm:shrink-0">
                <button
                  type="submit"
                  disabled={loading}
                  className="liquid-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Mencari...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Cek Status
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="lookupToken"
                  className="mb-1.5 block text-xs font-semibold text-slate-200"
                >
                  Token atau Link Tracking dari Nota WA
                </label>
                <input
                  id="lookupToken"
                  type="text"
                  placeholder="Tempel link /track/... atau kode token"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  className="liquid-input min-h-[48px] w-full rounded-full px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="sm:shrink-0">
                <button
                  type="submit"
                  disabled={loading}
                  className="liquid-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Mencari...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Cek Token
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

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

          {results ? (
            <div className="space-y-3 border-t border-slate-700/70 pt-4">
              <p className="text-xs font-bold text-[#10B981]">
                Ditemukan {results.length} pesanan:
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {results.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status as OrderStatus] ??
                    ORDER_STATUS_META.diterima;
                  const paymentMeta =
                    PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus] ??
                    PAYMENT_STATUS_META.bayar_saat_ambil;
                  const progress = getOrderProgressStep(order.status);

                  return (
                    <article
                      key={order.invoiceNo}
                      className="rounded-2xl border border-slate-700 bg-[#0F172A] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#10B981]">
                              #{order.invoiceNo}
                            </span>
                            {order.orderType === "pickup" ? (
                              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                Pickup{order.pickupArea ? `: ${order.pickupArea}` : ""}
                              </span>
                            ) : null}
                          </div>
                          <h3 className="mt-0.5 text-base font-bold text-white">
                            {order.firstName}
                          </h3>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300">
                        {order.itemsSummary}
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">
                            Progres: {order.statusLabel}
                          </span>
                          <span className="font-bold text-[#10B981]">
                            {progress.percent}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#10B981]"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
                        <div className="space-y-0.5">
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
                          <p className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {order.estDoneAtIso
                              ? `Est. selesai: ${formatTanggalWIB(order.estDoneAtIso, { includeTime: true })}`
                              : `Masuk: ${formatTanggalWIB(order.createdAtIso, { includeTime: true })}`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/track/${order.trackToken}?nota=1`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-600 bg-[#1E293B] px-3 py-2 text-xs font-bold text-white hover:border-[#10B981]"
                          >
                            <ReceiptText
                              className="h-3.5 w-3.5 text-[#10B981]"
                              aria-hidden="true"
                            />
                            Lihat Nota
                          </Link>
                          <Link
                            href={`/track/${order.trackToken}`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            Timeline
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}
