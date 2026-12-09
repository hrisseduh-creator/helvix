"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { HELVIX_BRAND } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";

export function ForgotPasswordForm() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [adminWaUrl, setAdminWaUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalized = normalizePhone(phone);

  async function handleRequestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!normalized || normalized.length < 10) {
      setErrorMsg(
        "Masukkan nomor WhatsApp terdaftar (contoh: 081245631235)."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized }),
      });
      const data = (await response.json()) as {
        error?: string;
        devCode?: string;
        adminWaUrl?: string;
      };

      if (!response.ok) {
        setErrorMsg(data.error ?? "Gagal memproses permintaan reset.");
        setLoading(false);
        return;
      }

      setDevCodeHint(data.devCode ?? null);
      setAdminWaUrl(data.adminWaUrl ?? null);
      setStep("reset");
      setLoading(false);
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
      setLoading(false);
    }
  }

  async function handleResetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const cleanCode = code.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setErrorMsg("Masukkan 6 digit kode reset password.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg("Password baru minimal 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi password baru tidak sama.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalized,
          code: cleanCode,
          newPassword,
          confirmPassword,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setErrorMsg(data.error ?? "Kode reset salah atau kedaluwarsa.");
        setLoading(false);
        return;
      }

      setStep("done");
      setLoading(false);
    } catch {
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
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
        <h1 className="text-xl font-extrabold text-white">Lupa Password</h1>
        <p className="text-xs text-slate-400">
          Atur ulang password akun Anda menggunakan nomor WhatsApp terdaftar.
        </p>
      </div>

      {step === "request" ? (
        <form onSubmit={handleRequestCode} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="forgotPhone"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Phone
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              Nomor WhatsApp Terdaftar
            </label>
            <input
              id="forgotPhone"
              type="tel"
              inputMode="tel"
              placeholder="081245631235 (contoh)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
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
            className="liquid-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Membuat Kode Reset...
              </>
            ) : (
              "Minta Kode Reset"
            )}
          </button>
        </form>
      ) : null}

      {step === "reset" ? (
        <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
          {devCodeHint ? (
            <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 p-3 text-xs text-emerald-200">
              <p className="font-bold text-white">
                Kode Reset Anda: <span className="font-mono text-base text-[#10B981]">{devCodeHint}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/80">
                (Ditampilkan otomatis di mode lokal/development, berlaku 15 menit)
              </p>
            </div>
          ) : null}

          {adminWaUrl ? (
            <a
              href={adminWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#10B981]"
            >
              <MessageCircle
                className="h-4 w-4 text-[#10B981]"
                aria-hidden="true"
              />
              Hubungi Admin WA jika butuh kode reset
            </a>
          ) : null}

          <div>
            <label
              htmlFor="resetCode"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <KeyRound
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              Kode Reset 6 Digit
            </label>
            <input
              id="resetCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Contoh: 123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-[#0F172A] px-3.5 py-2.5 text-center font-mono text-base tracking-widest text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none focus:ring-1 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <label
              htmlFor="newPass"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Lock className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              Password Baru
            </label>
            <input
              id="newPass"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="confirmNewPass"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Konfirmasi Password Baru
            </label>
            <input
              id="confirmNewPass"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="liquid-input min-h-[44px] w-full rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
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
            className="liquid-btn-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold text-slate-950 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Menyimpan Password...
              </>
            ) : (
              "Simpan Password Baru"
            )}
          </button>
        </form>
      ) : null}

      {step === "done" ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#10B981]/20 text-[#10B981]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold text-white">
              Password Berhasil Diperbarui!
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Silakan login menggunakan nomor WhatsApp dan password baru Anda.
            </p>
          </div>
          <Link
            href="/login"
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Login Sekarang
          </Link>
        </div>
      ) : null}

      <div className="border-t border-slate-700/70 pt-4 text-center text-xs text-slate-400">
        <Link href="/login" className="font-semibold text-[#10B981] hover:text-emerald-300">
          ← Kembali ke Halaman Login
        </Link>
      </div>
    </div>
  );
}
