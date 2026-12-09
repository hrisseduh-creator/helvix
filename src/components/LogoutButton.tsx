"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";

interface LogoutButtonProps {
  redirectTo?: string;
  className?: string;
  label?: string;
}

export function LogoutButton({
  redirectTo = "/login",
  className = "",
  label = "Keluar",
}: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push(redirectTo);
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${className}`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}
