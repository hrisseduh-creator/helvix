import { MessageCircle } from "lucide-react";

interface WhatsAppButtonProps {
  href: string;
  label: string;
  variant?: "primary" | "warning" | "outline";
  className?: string;
}

export function WhatsAppButton({
  href,
  label,
  variant = "primary",
  className = "",
}: WhatsAppButtonProps) {
  const variantClasses =
    variant === "warning"
      ? "bg-[#F59E0B] text-slate-950 hover:bg-amber-400"
      : variant === "outline"
        ? "border border-[#10B981]/60 bg-[#10B981]/10 text-[#10B981] hover:bg-[#10B981]/20"
        : "bg-[#10B981] text-slate-950 hover:bg-emerald-400";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${variantClasses} ${className}`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
