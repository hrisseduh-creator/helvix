"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Printer, ReceiptText, X } from "lucide-react";
import {
  OrderReceiptCard,
  type ReceiptOrderData,
} from "@/components/OrderReceiptCard";

const emptySubscribe = () => () => {};

interface ReceiptModalButtonProps {
  order: ReceiptOrderData;
  trackingUrl: string;
  label?: string;
  variant?: "primary" | "outline" | "compact";
  className?: string;
  defaultOpen?: boolean;
}

export function ReceiptModalButton({
  order,
  trackingUrl,
  label = "Lihat Nota Struk",
  variant = "outline",
  className = "",
  defaultOpen = false,
}: ReceiptModalButtonProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!open) {
      document.body.classList.remove("receipt-modal-active");
      return;
    }
    document.body.classList.add("receipt-modal-active");
    return () => {
      document.body.classList.remove("receipt-modal-active");
    };
  }, [open]);

  const btnStyle =
    variant === "primary"
      ? "min-h-[44px] rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
      : variant === "compact"
        ? "min-h-[36px] rounded-lg border border-slate-600 bg-[#1E293B] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-[#10B981] hover:text-white"
        : "min-h-[44px] rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-slate-100 hover:border-[#10B981] hover:text-white";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${btnStyle} ${className}`}
      >
        <ReceiptText className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && isClient
        ? createPortal(
            <div
              data-receipt-modal="true"
              role="dialog"
              aria-modal="true"
              aria-label={`Struk Pemesanan ${order.invoiceNo}`}
              className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 px-3 py-6 backdrop-blur-sm print:static print:overflow-visible print:bg-white print:p-0"
            >
              <div className="w-full max-w-[440px] space-y-3 print:max-w-none">
                <div className="no-print flex items-center justify-between gap-2 rounded-2xl border border-slate-700 bg-[#1E293B] px-4 py-2.5">
                  <span className="text-xs font-bold text-white">
                    Struk Pemesanan #{order.invoiceNo}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Cetak / PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Tutup Struk"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-[#0F172A] text-slate-300 hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <OrderReceiptCard order={order} trackingUrl={trackingUrl} />
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
