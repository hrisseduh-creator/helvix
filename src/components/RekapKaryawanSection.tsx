"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  MessageCircle,
  Printer,
  Users,
  X,
} from "lucide-react";
import { KaryawanSalarySlipCard } from "@/components/KaryawanSalarySlipCard";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type { KaryawanPayrollRow } from "@/lib/payroll";
import type { SalarySlipDto } from "@/lib/queries";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

const emptySubscribe = () => () => {};

interface RekapKaryawanSectionProps {
  ratePerItem: number;
  periodLabel: string;
  employees: KaryawanPayrollRow[];
  slips: SalarySlipDto[];
  totalPeriodItems: number;
  totalPeriodSalary: number;
  totalUnpaidItems: number;
  totalUnpaidSalary: number;
  totalAllTimeItems: number;
  totalAllTimeSalary: number;
}

export function RekapKaryawanSection({
  ratePerItem,
  periodLabel,
  employees,
  slips,
  totalPeriodItems,
  totalPeriodSalary,
  totalUnpaidItems,
  totalUnpaidSalary,
  totalAllTimeItems,
  totalAllTimeSalary,
}: RekapKaryawanSectionProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [payingId, setPayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeSlip, setActiveSlip] = useState<SalarySlipDto | null>(null);

  useEffect(() => {
    if (!activeSlip) {
      document.body.classList.remove("receipt-modal-active");
      return;
    }
    document.body.classList.add("receipt-modal-active");
    return () => {
      document.body.classList.remove("receipt-modal-active");
    };
  }, [activeSlip]);

  async function handleMarkSalaryPaid(emp: KaryawanPayrollRow) {
    if (payingId || emp.unpaidCompletedItems <= 0) return;
    setErrorMsg(null);
    setPayingId(emp.employeeId);

    try {
      const response = await fetch(
        `/api/rekap/karyawan/${emp.employeeId}/pay`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            periodLabel,
          }),
        }
      );
      const data = (await response.json()) as {
        error?: string;
        slip?: SalarySlipDto;
      };
      if (!response.ok || !data.slip) {
        setErrorMsg(data.error ?? "Gagal memproses pembayaran gaji.");
        setPayingId(null);
        return;
      }

      setPayingId(null);
      setActiveSlip(data.slip);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setPayingId(null);
    }
  }

  return (
    <section
      id="rekap-gaji-karyawan"
      aria-label="Rekap gaji karyawan per item"
      className="liquid-glass-prism rounded-[26px] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-xl bg-[#10B981]/15 p-2 text-[#10B981]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Rekap Gaji Karyawan
            </h2>
            <p className="text-xs text-slate-400">
              Upah tetap{" "}
              <strong className="text-[#10B981]">
                {formatRupiah(ratePerItem)} / item
              </strong>{" "}
              untuk pesanan selesai (Siap Diambil / Sudah Diambil). Tekan{" "}
              <strong className="text-white">Gaji Sudah Dibayar</strong> untuk
              menerbitkan Slip Gaji resmi.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#0F172A] px-3 py-2 text-right">
            <p className="text-[10px] text-slate-400">
              Siap Dibayar ({totalUnpaidItems} item)
            </p>
            <p className="text-sm font-black text-[#F59E0B] tabular-nums">
              {formatRupiah(totalUnpaidSalary)}
            </p>
          </div>
          <div className="rounded-xl border border-[#10B981]/40 bg-[#0F172A] px-3 py-2 text-right">
            <p className="text-[10px] text-slate-400">
              Periode Ini ({totalPeriodItems} item)
            </p>
            <p className="text-sm font-black text-[#10B981] tabular-nums">
              {formatRupiah(totalPeriodSalary)}
            </p>
            <p className="text-[10px] text-slate-500">
              Total Akumulasi: {formatRupiah(totalAllTimeSalary)} (
              {totalAllTimeItems} item)
            </p>
          </div>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {employees.length === 0 ? (
        <p className="rounded-xl bg-[#0F172A] p-4 text-center text-xs text-slate-400">
          Belum ada akun karyawan aktif di sistem.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {employees.map((emp) => {
            const empSlips = slips.filter(
              (s) => s.employeeId === emp.employeeId
            );
            const isPaying = payingId === emp.employeeId;

            return (
              <div
                key={emp.employeeId}
                className="rounded-2xl border border-slate-700/80 bg-[#0F172A] p-3.5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      {emp.name}
                    </h3>
                    <p className="font-mono text-[11px] text-slate-400">
                      +{emp.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">
                      Belum Dibayar
                    </p>
                    <p
                      className={`text-base font-black tabular-nums ${
                        emp.unpaidSalary > 0
                          ? "text-[#F59E0B]"
                          : "text-[#10B981]"
                      }`}
                    >
                      {formatRupiah(emp.unpaidSalary)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#1E293B] p-2">
                    <p className="text-xs font-extrabold text-white tabular-nums">
                      {emp.periodCompletedItems} item
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Periode ({formatRupiah(emp.periodSalary)})
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1E293B] p-2">
                    <p className="text-xs font-extrabold text-[#F59E0B] tabular-nums">
                      {emp.inProgressItems} item
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Sedang Proses
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1E293B] p-2">
                    <p className="text-xs font-extrabold text-[#10B981] tabular-nums">
                      {emp.paidCompletedItems} item
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Dibayar ({formatRupiah(emp.paidSalary)})
                    </p>
                  </div>
                </div>

                {/* Tombol Gaji Sudah Dibayar */}
                <div className="pt-1">
                  {emp.unpaidCompletedItems > 0 ? (
                    <button
                      type="button"
                      disabled={Boolean(payingId)}
                      onClick={() => handleMarkSalaryPaid(emp)}
                      className="liquid-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isPaying ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          Membuat Slip Gaji...
                        </>
                      ) : (
                        <>
                          <Banknote className="h-4 w-4" aria-hidden="true" />
                          Gaji Sudah Dibayar ({emp.unpaidCompletedItems} item •{" "}
                          {formatRupiah(emp.unpaidSalary)})
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B]/60 px-3 py-2 text-xs font-semibold text-slate-400">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[#10B981]"
                        aria-hidden="true"
                      />
                      Tidak ada item belum dibayar
                    </div>
                  )}
                </div>

                {/* Rincian Pekerjaan Periode Ini */}
                {emp.periodOrders.length > 0 ? (
                  <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                    <p className="text-[11px] font-semibold text-slate-300">
                      Pekerjaan Selesai Periode Ini:
                    </p>
                    {emp.periodOrders.map((ord) => (
                      <Link
                        key={ord.id}
                        href={`/orders/${ord.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#1E293B]/60 px-2.5 py-1.5 text-xs hover:bg-[#1E293B]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-[#10B981]">
                              #{ord.invoiceNo}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                ord.payoutId
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {ord.payoutId ? "Sudah Dibayar" : "Belum Dibayar"}
                            </span>
                          </div>
                          <p className="truncate text-[10px] text-slate-400">
                            {ord.customerName} • {ord.itemsSummary}
                          </p>
                        </div>
                        <span className="shrink-0 font-bold text-white tabular-nums">
                          {ord.totalQty}x • {formatRupiah(ord.salary)}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}

                {/* Riwayat Slip Gaji Karyawan */}
                {empSlips.length > 0 ? (
                  <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
                    <p className="text-[11px] font-semibold text-slate-300">
                      Riwayat Slip Gaji ({empSlips.length}):
                    </p>
                    <div className="space-y-1.5">
                      {empSlips.slice(0, 5).map((slip) => (
                        <div
                          key={slip.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-bold text-white">
                              {slip.slipNo}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatTanggalWIB(slip.paidAtIso, {
                                includeTime: true,
                              })}{" "}
                              • {slip.itemCount} item
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-[#10B981] tabular-nums">
                              {formatRupiah(slip.totalAmount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveSlip(slip)}
                              className="liquid-btn-violet inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-white"
                            >
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Slip Gaji
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Slip Gaji Printable */}
      {activeSlip && isClient
        ? createPortal(
            <div
              data-receipt-modal="true"
              role="dialog"
              aria-modal="true"
              aria-label={`Slip Gaji ${activeSlip.slipNo}`}
              className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/85 px-3 py-6 backdrop-blur-sm print:static print:overflow-visible print:bg-white print:p-0"
            >
              <div className="w-full max-w-[480px] space-y-3 print:max-w-none">
                <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700 bg-[#1E293B] px-4 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-white">
                      Slip Gaji #{activeSlip.slipNo}
                    </p>
                    <p className="text-[10px] text-[#10B981]">
                      {activeSlip.employeeName} •{" "}
                      {formatRupiah(activeSlip.totalAmount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Cetak / PDF
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        activeSlip.employeePhone,
                        `Halo ${activeSlip.employeeName} 👋 Gaji Helvix Anda sudah dibayarkan.\n\nNo. Slip: ${activeSlip.slipNo}\nTotal Item: ${activeSlip.itemCount} item (${formatRupiah(activeSlip.ratePerItem)}/item)\nTotal Gaji: *${formatRupiah(activeSlip.totalAmount)}*\nStatus: SUDAH DIBAYAR\n\nTerima kasih atas kerja kerasnya!`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <MessageCircle
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Kirim WA
                    </a>
                    <Link
                      href={`/rekap/slip/${activeSlip.id}`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-600 bg-[#0F172A] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Halaman Cetak
                    </Link>
                    <button
                      type="button"
                      aria-label="Tutup slip gaji"
                      onClick={() => setActiveSlip(null)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-[#0F172A] text-slate-300 hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <KaryawanSalarySlipCard slip={activeSlip} />
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
