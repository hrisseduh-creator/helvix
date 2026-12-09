"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Package,
} from "lucide-react";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_META,
  type PaymentMethod,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { getKaryawanNextStage } from "@/lib/payroll";

interface KaryawanOrderDetailActionsProps {
  orderId: string;
  invoiceNo: string;
  currentStatus: string;
  isClaimedByMe: boolean;
  isUnclaimed: boolean;
  assignedName: string | null;
  total: number;
  paidAmount: number;
}

export function KaryawanOrderDetailActions({
  orderId,
  invoiceNo,
  currentStatus,
  isClaimedByMe,
  isUnclaimed,
  assignedName,
  total,
  paidAmount,
}: KaryawanOrderDetailActionsProps) {
  const router = useRouter();
  const next = getKaryawanNextStage(currentStatus);
  const remaining = Math.max(0, total - paidAmount);

  const [settleOnDelivery, setSettleOnDelivery] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleClaim() {
    if (busy) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);

    try {
      const response = await fetch(`/api/karyawan/orders/${orderId}/claim`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal mengambil pesanan.");
        setBusy(false);
        return;
      }
      setSuccessMsg(`Pesanan #${invoiceNo} berhasil masuk ke daftar tugas Anda.`);
      setBusy(false);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setBusy(false);
    }
  }

  async function handleAdvance() {
    if (!next || busy) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);

    const willSettle =
      next.nextStatus === "diambil" && remaining > 0 && settleOnDelivery;

    try {
      const response = await fetch(`/api/karyawan/orders/${orderId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          willSettle
            ? { settlePayment: true, paymentMethod }
            : {}
        ),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal memperbarui status order.");
        setBusy(false);
        return;
      }

      setSuccessMsg(
        willSettle
          ? `Pesanan selesai diantar/diambil & pelunasan ${formatRupiah(remaining)} (${PAYMENT_METHOD_META[paymentMethod].label}) tercatat.`
          : `Status diperbarui ke ${next.actionLabel}.`
      );
      setBusy(false);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4 space-y-3">
      <h2 className="text-sm font-bold text-white">
        Aksi Pengerjaan &amp; Pengantaran Karyawan
      </h2>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 p-3 text-xs text-emerald-100"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {isUnclaimed && currentStatus !== "diambil" ? (
        <button
          type="button"
          disabled={busy}
          onClick={handleClaim}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Mengambil pesanan...
            </>
          ) : (
            <>
              <Package className="h-4 w-4" aria-hidden="true" />
              Ambil &amp; Kerjakan / Antar Pesanan Ini
            </>
          )}
        </button>
      ) : !isClaimedByMe && assignedName ? (
        <p className="rounded-xl bg-[#0F172A] p-3 text-xs text-slate-400">
          Pesanan ini sedang ditangani oleh karyawan{" "}
          <strong className="text-white">{assignedName}</strong>.
        </p>
      ) : next ? (
        <div className="space-y-3">
          {next.nextStatus === "diambil" && remaining > 0 ? (
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#0F172A] p-3 space-y-2.5 text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-amber-200">
                <input
                  type="checkbox"
                  checked={settleOnDelivery}
                  onChange={(e) => setSettleOnDelivery(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-[#10B981]"
                />
                Catat pelunasan {formatRupiah(remaining)} saat antar / serah
                terima
              </label>

              {settleOnDelivery ? (
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const selected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-bold ${
                          selected
                            ? "border-[#10B981] bg-[#10B981]/20 text-[#10B981]"
                            : "border-slate-700 bg-[#1E293B] text-slate-300"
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
            disabled={busy}
            onClick={handleAdvance}
            className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition-colors disabled:opacity-60 ${
              next.nextStatus === "diambil"
                ? "bg-[#10B981] text-slate-950 hover:bg-emerald-400"
                : next.nextStatus === "siap_diambil"
                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  : "bg-sky-500 text-slate-950 hover:bg-sky-400"
            }`}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Memperbarui status...
              </>
            ) : (
              <>
                <span>{next.actionLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 p-3 text-xs text-emerald-100">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#10B981]"
            aria-hidden="true"
          />
          <span>Pesanan telah selesai diantar / diambil pelanggan.</span>
        </div>
      )}
    </section>
  );
}
