import { NextResponse } from "next/server";
import { hashPassword, hashResetCode } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

interface ResetBody {
  phone?: unknown;
  code?: unknown;
  newPassword?: unknown;
  confirmPassword?: unknown;
}

export async function POST(request: Request) {
  let body: ResetBody;
  try {
    body = (await request.json()) as ResetBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const phone = normalizePhone(rawPhone);
  const code = typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";
  const newPassword =
    typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!phone || phone.length < 10) {
    return NextResponse.json(
      { error: "Nomor WhatsApp tidak valid." },
      { status: 400 }
    );
  }

  if (code.length !== 6) {
    return NextResponse.json(
      { error: "Masukkan 6 digit kode reset password." },
      { status: 400 }
    );
  }

  if (newPassword.length < 6) {
    return NextResponse.json(
      { error: "Password baru minimal 6 karakter." },
      { status: 400 }
    );
  }

  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: "Konfirmasi password baru tidak sama." },
      { status: 400 }
    );
  }

  const codeHash = hashResetCode(code);
  const now = new Date();

  const [member, admin] = await Promise.all([
    prisma.member.findUnique({
      where: { phone },
      select: { id: true, resetCodeHash: true, resetExpiresAt: true },
    }),
    prisma.admin.findUnique({
      where: { phone },
      select: { id: true, resetCodeHash: true, resetExpiresAt: true },
    }),
  ]);

  const memberValid =
    Boolean(member?.resetCodeHash) &&
    member?.resetCodeHash === codeHash &&
    Boolean(member?.resetExpiresAt && member.resetExpiresAt > now);

  const adminValid =
    Boolean(admin?.resetCodeHash) &&
    admin?.resetCodeHash === codeHash &&
    Boolean(admin?.resetExpiresAt && admin.resetExpiresAt > now);

  if (!memberValid && !adminValid) {
    return NextResponse.json(
      {
        error:
          "Kode reset salah atau sudah kedaluwarsa. Minta kode baru melalui Lupa Password.",
      },
      { status: 400 }
    );
  }

  const newHash = hashPassword(newPassword);

  if (memberValid && member) {
    await prisma.member.update({
      where: { id: member.id },
      data: {
        passwordHash: newHash,
        resetCodeHash: null,
        resetExpiresAt: null,
      },
    });
  }

  if (adminValid && admin) {
    await prisma.admin.update({
      where: { id: admin.id },
      data: {
        passwordHash: newHash,
        resetCodeHash: null,
        resetExpiresAt: null,
      },
    });
  }

  return NextResponse.json({
    ok: true,
    message: "Password berhasil diperbarui. Silakan masuk dengan password baru.",
  });
}
