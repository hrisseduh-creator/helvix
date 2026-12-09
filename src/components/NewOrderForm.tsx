"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ReceiptText,
  User,
  Wallet,
} from "lucide-react";
import {
  CREATE_ORDER_PAYMENT_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type CreateOrderPaymentStatus,
  type PaymentMethod,
} from "@/lib/constants";
import { calculateOrderTotals, calculatePaymentSummary } from "@/lib/calculations";
import { formatRupiah } from "@/lib/format";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";
import type { ServiceDto } from "@/lib/queries";

interface NewOrderFormProps {
  services: ServiceDto[];
  defaultEstDoneAt: string;
}

export function NewOrderForm({
  services,
  defaultEstDoneAt,
}: NewOrderFormProps) {
  const router = useRouter();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [estDoneAt, setEstDoneAt] = useState(defaultEstDoneAt);
  const [rackCode, setRackCode] = useState("");
  const [paymentStatus, setPaymentStatus] =
    useState<CreateOrderPaymentStatus>("lunas");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedPhone = useMemo(
    () => normalizePhone(customerPhone),
    [customerPhone]
  );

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

  const paymentSummary = useMemo(
    () => calculatePaymentSummary(totals.total, paymentStatus, 0),
    [totals.total, paymentStatus]
  );

  function updateQty(serviceId: string, delta: number) {
    setQuantities((prev) => {
      const current = prev[serviceId] ?? 0;
      const next = Math.max(0, current + delta);
      return {
        ...prev,
        [serviceId]: next,
      };
    });
    if (errorMessage) {
      setErrorMessage(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!customerName.trim()) {
      setErrorMessage("Nama pelanggan wajib diisi.");
      return;
    }

    if (!isValidWhatsAppPhone(normalizedPhone)) {
      setErrorMessage(
        "Nomor WhatsApp tidak valid. Masukkan nomor aktif seperti 087722535322."
      );
      return;
    }

    if (totals.items.length === 0 || totals.totalQty <= 0) {
      setErrorMessage("Pilih minimal 1 layanan (jumlah > 0).");
      return;
    }

    if (!paymentSummary.isValid) {
      setErrorMessage(
        paymentSummary.errorMessage ?? "Periksa kembali nominal pembayaran."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: normalizedPhone,
          notes: notes.trim(),
          estDoneAt,
          rackCode: rackCode.trim(),
          paymentStatus,
          paymentMethod:
            paymentStatus === "bayar_saat_ambil" ? undefined : paymentMethod,
          dpAmount: 0,
          items: totals.items.map((item) => ({
            serviceId: item.serviceId,
            qty: item.qty,
          })),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        order?: { id: string };
      };

      if (!response.ok || !data.order) {
        setErrorMessage(
          data.error ?? "Gagal menyimpan order. Silakan coba lagi."
        );
        setSubmitting(false);
        return;
      }

      router.push(`/orders/${data.order.id}?baru=1`);
      router.refresh();
    } catch {
      setErrorMessage(
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi."
      );
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
      noValidate
    >
      <div className="space-y-4 lg:col-span-7">
        {/* Data Pelanggan */}
        <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-white">Data Pelanggan</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customerName"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Nama Pelanggan <span className="text-rose-400">*</span>
              </label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                required
                autoComplete="name"
                placeholder="Contoh: Bima Pratama"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
              />
            </div>

            <div>
              <label
                htmlFor="customerPhone"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Nomor WhatsApp <span className="text-rose-400">*</span>
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="Contoh: 0877-2253-5322"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
              />
              <p className="mt-1.5 text-xs text-slate-400">
                {customerPhone.trim() ? (
                  isValidWhatsAppPhone(normalizedPhone) ? (
                    <span className="inline-flex items-center gap-1 text-[#10B981]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Format WA:{" "}
                      <span className="font-mono">{normalizedPhone}</span>
                    </span>
                  ) : (
                    <span className="text-amber-300">
                      Akan dinormalisasi ke 628... (minimal 10 digit)
                    </span>
                  )
                ) : (
                  "Otomatis dinormalisasi ke format 628..."
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Pilih Layanan */}
        <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ReceiptText
                className="h-4 w-4 text-[#10B981]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-white">
                Pilih Layanan Satuan
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {totals.totalQty} item
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {services.map((service) => {
            const qty = quantities[service.id] ?? 0;
            const lineSubtotal = service.price * qty;

            return (
              <div
                key={service.id}
                className={`rounded-xl border p-3 transition-colors ${
                  qty > 0
                    ? "border-[#10B981]/60 bg-[#0F172A]"
                    : "border-slate-700/80 bg-[#0F172A]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {service.category}
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {service.name}
                    </p>
                    <p className="text-xs text-[#10B981] tabular-nums">
                      {formatRupiah(service.price)}{" "}
                      <span className="text-slate-400">/ {service.unit}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQty(service.id, -1)}
                      disabled={qty === 0}
                      aria-label={`Kurangi jumlah ${service.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600 bg-[#1E293B] text-white transition-colors hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <span
                      className="w-7 text-center text-sm font-bold text-white tabular-nums"
                      aria-label={`Jumlah ${service.name}`}
                    >
                      {qty}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateQty(service.id, 1)}
                      aria-label={`Tambah jumlah ${service.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981] text-slate-950 transition-colors hover:bg-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {qty > 0 ? (
                  <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-2 text-xs">
                    <span className="text-slate-400">Subtotal</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatRupiah(lineSubtotal)}
                    </span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
      </div>

      <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
      {/* Detail Kondisi, Estimasi & Rak */}
      <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
        <div>
          <label
            htmlFor="notes"
            className="mb-1.5 block text-xs font-medium text-slate-300"
          >
            Catatan Kondisi / Detail Barang (opsional)
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            placeholder="Contoh: Nike Air Force 1 putih, tali kotor"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="estDoneAt"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <CalendarClock
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              Estimasi Selesai (WIB)
            </label>
            <input
              id="estDoneAt"
              name="estDoneAt"
              type="datetime-local"
              value={estDoneAt}
              onChange={(e) => setEstDoneAt(e.target.value)}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <label
              htmlFor="rackCode"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <MapPin
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              Lokasi Rak (opsional)
            </label>
            <input
              id="rackCode"
              name="rackCode"
              type="text"
              placeholder="Contoh: A-01"
              value={rackCode}
              onChange={(e) => setRackCode(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2 text-sm uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
            />
          </div>
        </div>
      </section>

      {/* Pembayaran */}
      <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-white">Pembayaran</h2>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-300">
            Waktu Pembayaran
          </span>
          <div className="grid grid-cols-2 gap-2">
            {CREATE_ORDER_PAYMENT_STATUSES.map((status) => {
              const selected = paymentStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setPaymentStatus(status);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold leading-tight transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    selected
                      ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                      : "border-slate-600 bg-[#0F172A] text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {PAYMENT_STATUS_META[status].label}
                </button>
              );
            })}
          </div>
        </div>

        {paymentStatus === "lunas" ? (
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    aria-pressed={selected}
                    className={`min-h-[44px] rounded-xl border px-1.5 py-2 text-xs font-semibold leading-tight transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      selected
                        ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                        : "border-slate-600 bg-[#0F172A] text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {PAYMENT_METHOD_META[method].label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-slate-700/70 bg-[#0F172A] px-3 py-2.5 text-xs text-slate-400">
            Dibayar di akhir saat barang sudah selesai dan diambil / diantar.
          </p>
        )}
      </section>

      {/* Ringkasan & Simpan */}
      <section className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-300">
            Total Harga ({totals.totalQty} item)
          </span>
          <span className="text-xl font-extrabold text-white tabular-nums">
            {formatRupiah(totals.total)}
          </span>
        </div>

        {paymentStatus !== "lunas" && totals.total > 0 ? (
          <div className="flex items-center justify-between border-t border-slate-700/70 pt-2 text-xs">
            <span className="text-slate-400">Sisa Tagihan</span>
            <span className="font-bold text-[#F59E0B] tabular-nums">
              {formatRupiah(paymentSummary.remainingAmount)}
            </span>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Menyimpan Order...
            </>
          ) : (
            "Simpan Order"
          )}
        </button>
      </section>
      </div>
    </form>
  );
}
