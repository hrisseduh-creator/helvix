"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Wallet,
} from "lucide-react";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_META,
  type PaymentMethod,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { getNextOrderStatus } from "@/lib/orders";

interface OrderDetailActionsProps {
  orderId: string;
  currentStatus: string;
  total: number;
  paidAmount: number;
  initialRackCode: string | null;
  initialNotes: string | null;
  initialEstDoneAtInput: string;
}

export function OrderDetailActions({
  orderId,
  currentStatus,
  total,
  paidAmount,
  initialRackCode,
  initialNotes,
  initialEstDoneAtInput,
}: OrderDetailActionsProps) {
  const router = useRouter();
  const next = getNextOrderStatus(currentStatus);
  const remaining = Math.max(0, total - paidAmount);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("tunai");
  const [settleOnPickup, setSettleOnPickup] = useState(true);
  const [pickupMethod, setPickupMethod] = useState<PaymentMethod>("tunai");

  const [editOpen, setEditOpen] = useState(false);
  const [rackCode, setRackCode] = useState(initialRackCode ?? "");
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [estDoneAt, setEstDoneAt] = useState(initialEstDoneAtInput);

  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleAdvanceStatus() {
    if (!next || loadingStatus) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoadingStatus(true);

    const willSettleOnPickup =
      next.nextStatus === "diambil" && remaining > 0 && settleOnPickup;

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          willSettleOnPickup
            ? { settlePayment: true, paymentMethod: pickupMethod }
            : {}
        ),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui status order.");
        setLoadingStatus(false);
        return;
      }

      const stageText = next.buttonLabel.replace(/^(Pindah ke |Tandai )/, "");
      setSuccessMsg(
        willSettleOnPickup
          ? `Status diperbarui ke ${stageText} & pelunasan ${formatRupiah(remaining)} (${PAYMENT_METHOD_META[pickupMethod].label}) dicatat.`
          : `Status diperbarui ke ${stageText}.`
      );
      setLoadingStatus(false);
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
      setLoadingStatus(false);
    }
  }

  async function handleSettlePayment() {
    if (remaining <= 0 || loadingPayment) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoadingPayment(true);

    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: selectedMethod }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal mencatat pelunasan.");
        setLoadingPayment(false);
        return;
      }

      setSuccessMsg(
        `Pelunasan ${formatRupiah(remaining)} (${PAYMENT_METHOD_META[selectedMethod].label}) dicatat.`
      );
      setLoadingPayment(false);
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
      setLoadingPayment(false);
    }
  }

  async function handleSaveMeta(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loadingEdit) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoadingEdit(true);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rackCode: rackCode.trim(),
          notes: notes.trim(),
          estDoneAt,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menyimpan perubahan order.");
        setLoadingEdit(false);
        return;
      }

      setSuccessMsg("Rak, estimasi & catatan order berhasil diperbarui.");
      setLoadingEdit(false);
      setEditOpen(false);
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
      setLoadingEdit(false);
    }
  }

  return (
    <div className="space-y-4">
      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#10B981]/50 bg-[#10B981]/15 p-3 text-xs text-emerald-200"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
            aria-hidden="true"
          />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Tombol Maju Status */}
      {next ? (
        <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-3">
          <h2 className="text-sm font-bold text-white">Proses Order</h2>

          {next.nextStatus === "diambil" && remaining > 0 ? (
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#0F172A] p-3 space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-amber-200">
                <input
                  type="checkbox"
                  checked={settleOnPickup}
                  onChange={(e) => setSettleOnPickup(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-[#10B981]"
                />
                <span>
                  Sekaligus lunasi sisa tagihan{" "}
                  <strong className="text-[#F59E0B] tabular-nums">
                    {formatRupiah(remaining)}
                  </strong>
                </span>
              </label>

              {settleOnPickup ? (
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const selected = pickupMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPickupMethod(method)}
                        aria-pressed={selected}
                        className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                            : "border-slate-700 bg-[#1E293B] text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        {PAYMENT_METHOD_META[method].label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleAdvanceStatus}
            disabled={loadingStatus}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            {loadingStatus ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Memproses...
              </>
            ) : (
              <>
                <span>{next.buttonLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </section>
      ) : null}

      {/* Pelunasan Tagihan jika Belum Lunas */}
      {remaining > 0 ? (
        <section className="rounded-2xl border border-[#F59E0B]/40 bg-[#1E293B] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white">
                Catat Pelunasan Tagihan
              </h2>
            </div>
            <span className="text-sm font-extrabold text-[#F59E0B] tabular-nums">
              {formatRupiah(remaining)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((method) => {
              const selected = selectedMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setSelectedMethod(method)}
                  aria-pressed={selected}
                  className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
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

          <button
            type="button"
            onClick={handleSettlePayment}
            disabled={loadingPayment}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            {loadingPayment ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Menyimpan...
              </>
            ) : (
              `Lunasi ${formatRupiah(remaining)}`
            )}
          </button>
        </section>
      ) : null}

      {/* Edit Rak, Estimasi & Catatan */}
      <section className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4">
        <button
          type="button"
          onClick={() => setEditOpen((prev) => !prev)}
          aria-expanded={editOpen}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-200 hover:text-white"
        >
          <span className="inline-flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Ubah Kode Rak, Estimasi &amp; Catatan
          </span>
          {editOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {editOpen ? (
          <form onSubmit={handleSaveMeta} className="mt-3 space-y-3 border-t border-slate-700/70 pt-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="editRackCode"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Lokasi Rak
                </label>
                <input
                  id="editRackCode"
                  type="text"
                  placeholder="Contoh: A-02"
                  value={rackCode}
                  onChange={(e) => setRackCode(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                />
              </div>

              <div>
                <label
                  htmlFor="editEstDoneAt"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Estimasi Selesai (WIB)
                </label>
                <input
                  id="editEstDoneAt"
                  type="datetime-local"
                  value={estDoneAt}
                  onChange={(e) => setEstDoneAt(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="editNotes"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Catatan Kondisi Barang
              </label>
              <textarea
                id="editNotes"
                rows={2}
                placeholder="Merk, warna, atau kondisi barang..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
              />
            </div>

            <button
              type="submit"
              disabled={loadingEdit}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#10B981]/60 bg-[#10B981]/15 px-4 py-2 text-xs font-bold text-[#10B981] transition-colors hover:bg-[#10B981] hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingEdit ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
