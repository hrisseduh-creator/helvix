import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { buildSessionCookieConfig } from "@/lib/session";

interface RegisterBody {
  name?: unknown;
  phone?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
  defaultAddress?: unknown;
}

export async function POST(request: Request) {
  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Nama lengkap wajib diisi (minimal 2 karakter)." },
      { status: 400 }
    );
  }

  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const phone = normalizePhone(rawPhone);
  if (!isValidWhatsAppPhone(phone)) {
    return NextResponse.json(
      {
        error:
          "Nomor WhatsApp tidak valid. Gunakan format Indonesia seperti 081245631235.",
      },
      { status: 400 }
    );
  }

  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password minimal 6 karakter." },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "Konfirmasi password tidak sama." },
      { status: 400 }
    );
  }

  const defaultAddress =
    typeof body.defaultAddress === "string" && body.defaultAddress.trim()
      ? body.defaultAddress.trim()
      : null;

  const existing = await prisma.member.findUnique({
    where: { phone },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      {
        error:
          "Nomor WhatsApp sudah terdaftar sebagai member. Silakan login atau klik Lupa Password.",
      },
      { status: 400 }
    );
  }

  try {
    const member = await prisma.$transaction(async (tx) => {
      const created = await tx.member.create({
        data: {
          name,
          phone,
          passwordHash: hashPassword(password),
          points: WELCOME_BONUS_POINTS,
          defaultAddress,
          pointLogs: {
            create: {
              points: WELCOME_BONUS_POINTS,
              type: "bonus",
              description: "Bonus selamat datang Member Helvix",
            },
          },
        },
        select: {
          id: true,
          name: true,
          phone: true,
        },
      });

      // Hubungkan order lama dengan nomor WA yang sama ke akun member baru
      await tx.order.updateMany({
        where: { customerPhone: phone, memberId: null },
        data: { memberId: created.id },
      });

      return created;
    });

    const cookieCfg = buildSessionCookieConfig({
      userId: member.id,
      role: "member",
      phone: member.phone,
      name: member.name,
    });
    const response = NextResponse.json(
      {
        user: { id: member.id, name: member.name, role: "member" },
        redirectTo: "/member",
      },
      { status: 201 }
    );
    response.cookies.set(cookieCfg);
    return response;
  } catch (error) {
    console.error("Gagal mendaftarkan member:", error);
    return NextResponse.json(
      { error: "Gagal membuat akun member. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
