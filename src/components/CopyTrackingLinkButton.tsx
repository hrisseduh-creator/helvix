"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyTrackingLinkButtonProps {
  trackingUrl: string;
}

export function CopyTrackingLinkButton({
  trackingUrl,
}: CopyTrackingLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
          Link Tersalin
        </>
      ) : (
        <>
          <Copy className="h-4 w-4 text-slate-400" aria-hidden="true" />
          Salin Link Tracking
        </>
      )}
    </button>
  );
}
