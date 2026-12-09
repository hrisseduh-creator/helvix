"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Gift,
  Loader2,
  Lock,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { HELVIX_BRAND } from "@/lib/constants";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";

export function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [defaultAddress, setDefaultAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalized = normalizePhone(phone);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || name.trim().length < 2) {
      setErrorMsg("Nama lengkap minimal 2 karakter.");
      return;
    }

    if (!isValidWhatsAppPhone(normalized)) {
      setErrorMsg(
        "Nomor WhatsApp tidak valid. Gunakan format seperti 081245631235."
      );
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi password tidak sama.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: normalized,
          defaultAddress: defaultAddress.trim(),
          password,
          confirmPassword,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal mendaftar. Coba lagi.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo ?? "/member");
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
          <HelvixLogo size={40} />
          <div className="text-left">
            <p className="text-lg font-extrabold tracking-wider text-white">
              {HELVIX_BRAND.name}
            </p>
            <p className="text-xs font-medium text-[#10B981]">
              {HELVIX_BRAND.tagline}
            </p>
          </div>
        </Link>

        <h1 className="text-xl font-extrabold text-white">
          Daftar Member Helvix
        </h1>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3 py-1 text-xs font-bold text-[#F59E0B]">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          Bonus 500 Poin Member Baru!
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div>
          <label
            htmlFor="regName"
            className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
          >
            <User className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Nama Lengkap <span className="text-rose-400">*</span>
          </label>
          <input
            id="regName"
            type="text"
            autoComplete="name"
            required
            placeholder="Contoh: Bima Pratama"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="regPhone"
            className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
          >
            <Phone className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Nomor WhatsApp <span className="text-rose-400">*</span>
          </label>
          <input
            id="regPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            placeholder="081245631235 (contoh)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          {phone.trim() ? (
            <p className="mt-1 text-[11px]">
              {isValidWhatsAppPhone(normalized) ? (
                <span className="inline-flex items-center gap-1 text-[#10B981]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Format tersimpan:{" "}
                  <span className="font-mono">{normalized}</span>
                </span>
              ) : (
                <span className="text-amber-300">
                  Masukkan nomor WA Indonesia aktif (contoh: 081245631235)
                </span>
              )}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="regPassword"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Lock className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              Password <span className="text-rose-400">*</span>
            </label>
            <input
              id="regPassword"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Min. 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="regConfirm"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Ulangi Password <span className="text-rose-400">*</span>
            </label>
            <input
              id="regConfirm"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Ulangi password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="regAddress"
            className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
          >
            <MapPin className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Alamat Pickup Utama (opsional)
          </label>
          <input
            id="regAddress"
            type="text"
            autoComplete="street-address"
            placeholder="Contoh: Jl. Pahlawan No. 15, Kartoharjo, Madiun"
            value={defaultAddress}
            onChange={(e) => setDefaultAddress(e.target.value)}
            className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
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
              Mendaftarkan Akun...
            </>
          ) : (
            "Daftar & Klaim 500 Poin"
          )}
        </button>
      </form>

      <div className="space-y-2 border-t border-slate-700/70 pt-4 text-center text-xs text-slate-400">
        <p>
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-bold text-[#10B981] hover:text-emerald-300"
          >
            Masuk di sini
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
