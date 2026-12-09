import { SearchX } from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { HELVIX_BRAND } from "@/lib/constants";
import {
  buildCustomerChatAdminMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export default function TrackNotFound() {
  const chatUrl = buildWhatsAppUrl(
    HELVIX_BRAND.adminWaNumber,
    buildCustomerChatAdminMessage()
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F172A] px-4 py-8 text-slate-50">
      <div className="w-full max-w-md rounded-2xl border border-slate-700/70 bg-[#1E293B] p-6 text-center space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          <HelvixLogo size={36} />
          <div className="text-left">
            <p className="text-sm font-extrabold tracking-wider text-white">
              {HELVIX_BRAND.name}
            </p>
            <p className="text-[11px] font-medium text-[#10B981]">
              {HELVIX_BRAND.tagline}
            </p>
          </div>
        </div>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-[#F59E0B]">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-1">
          <h1 className="text-lg font-bold text-white">
            Nota Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-300">
            Link tracking tidak valid atau nota cucian tidak tersedia. Silakan
            periksa kembali link dari WhatsApp Helvix.
          </p>
        </div>

        <WhatsAppButton
          href={chatUrl}
          label="Chat Admin Helvix"
          className="w-full"
        />

        <p className="text-[11px] text-slate-400">{HELVIX_BRAND.address}</p>
      </div>
    </div>
  );
}
