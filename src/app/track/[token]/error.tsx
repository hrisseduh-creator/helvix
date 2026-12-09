"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { HELVIX_BRAND } from "@/lib/constants";
import {
  buildCustomerChatAdminMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export default function TrackError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chatUrl = buildWhatsAppUrl(
    HELVIX_BRAND.adminWaNumber,
    buildCustomerChatAdminMessage()
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F172A] px-4 py-8 text-slate-50">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#1E293B] p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-base font-bold text-white">
            Gagal Memuat Status Cucian
          </h1>
          <p className="text-xs text-slate-300">
            Silakan coba muat ulang halaman atau hubungi admin Helvix melalui
            WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Muat Ulang
        </button>
        <WhatsAppButton
          href={chatUrl}
          label="Chat Admin Helvix"
          variant="outline"
          className="w-full"
        />
      </div>
    </div>
  );
}
