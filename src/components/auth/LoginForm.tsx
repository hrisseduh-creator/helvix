"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Phone,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { HELVIX_BRAND } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";

interface LoginFormProps {
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalized = normalizePhone(phone);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!normalized || normalized.length < 10) {
      setErrorMsg(
        "Masukkan nomor WhatsApp yang valid (contoh: 081245631235)."
      );
      return;
    }

    if (!password) {
      setErrorMsg("Password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalized,
          password,
          portal: "auto",
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
        user?: { role?: "admin" | "karyawan" | "member" };
      };

      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal login. Periksa nomor WA & password.");
        setLoading(false);
        return;
      }

      let target = data.redirectTo ?? "/member";
      if (nextPath && nextPath.startsWith("/")) {
        if (data.user?.role === "admin") {
          target = nextPath;
        } else if (
          data.user?.role === "karyawan" &&
          nextPath.startsWith("/karyawan")
        ) {
          target = nextPath;
        } else if (
          data.user?.role === "member" &&
          nextPath.startsWith("/member")
        ) {
          target = nextPath;
        }
      }

      router.push(target);
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="liquid-glass-prism w-full max-w-md space-y-5 rounded-[28px] p-5 shadow-2xl sm:p-6">
      <div className="flex flex-col items-center text-center space-y-2">
        <Link href="/" className="flex items-center gap-2.5">
          <HelvixLogo size={42} />
          <div className="text-left">
            <p className="text-lg font-extrabold tracking-wider text-white">
              {HELVIX_BRAND.name}
            </p>
            <p className="text-xs font-medium text-[#10B981]">
              {HELVIX_BRAND.tagline}
            </p>
          </div>
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-white">Login</h1>
          <p className="mt-1 text-xs text-slate-400">
            Masukkan Nomor WhatsApp dan Password Anda.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="loginPhone"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"
          >
            <Phone className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Nomor WhatsApp
          </label>
          <input
            id="loginPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="081245631235 (contoh)"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          {phone.trim() ? (
            <p className="mt-1 text-[11px] text-slate-400">
              Format WA: <span className="font-mono text-[#10B981]">{normalized}</span>
            </p>
          ) : null}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="loginPassword"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Lock className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              Password
            </label>
            <Link
              href="/lupa-password"
              className="text-xs font-semibold text-[#F59E0B] hover:text-amber-300"
            >
              Lupa Password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="loginPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="liquid-input min-h-[44px] w-full rounded-2xl pl-3.5 pr-11 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan password" : "Tampilkan password"
              }
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="liquid-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Memproses...
            </>
          ) : (
            "Masuk"
          )}
        </button>
      </form>

      <div className="space-y-2 border-t border-slate-700/70 pt-4 text-center text-xs text-slate-400">
        <p>
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-bold text-[#10B981] hover:text-emerald-300"
          >
            Daftar Sekarang
          </Link>
        </p>
        <p>
          <Link href="/" className="text-slate-400 hover:text-white">
            ← Kembali ke Beranda Helvix
          </Link>
        </p>
      </div>
    </div>
  );
}
