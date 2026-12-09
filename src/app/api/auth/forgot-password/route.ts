import { NextResponse } from "next/server";
import { generateResetCode } from "@/lib/auth";
import { HELVIX_BRAND } from "@/lib/constants";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface ForgotBody {
  phone?: unknown;
}

export async function POST(request: Request) {
  let body: ForgotBody;
  try {
    body = (await request.json()) as ForgotBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const phone = normalizePhone(rawPhone);
  if (!phone || phone.length < 10) {
    return NextResponse.json(
      { error: "Masukkan nomor WhatsApp yang valid (contoh: 081245631235)." },
      { status: 400 }
    );
  }

  const [member, admin] = await Promise.all([
    prisma.member.findUnique({ where: { phone }, select: { id: true } }),
    prisma.admin.findUnique({ where: { phone }, select: { id: true } }),
  ]);

  if (!member && !admin) {
    return NextResponse.json(
      { error: "Nomor WhatsApp belum terdaftar di sistem Helvix." },
      { status: 404 }
    );
  }

  const { code, codeHash } = generateResetCode();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  if (member) {
    await prisma.member.update({
      where: { id: member.id },
      data: { resetCodeHash: codeHash, resetExpiresAt: expiresAt },
    });
  }
  if (admin) {
    await prisma.admin.update({
      where: { id: admin.id },
      data: { resetCodeHash: codeHash, resetExpiresAt: expiresAt },
    });
  }

  const adminWaUrl = buildWhatsAppUrl(
    HELVIX_BRAND.adminWaNumber,
    `Halo Admin Helvix 👋 Saya lupa password akun untuk nomor WA ${rawPhone} (${phone}). Mohon bantu kode reset password saya.`
  );

  return NextResponse.json({
    ok: true,
    message:
      "Kode reset password 6 digit telah dibuat (berlaku 15 menit). Masukkan kode tersebut untuk membuat password baru.",
    adminWaUrl,
    ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}),
  });
}
