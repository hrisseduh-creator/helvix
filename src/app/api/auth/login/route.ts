import { NextResponse } from "next/server";
import { verifyPassword, type UserRole } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { buildSessionCookieConfig } from "@/lib/session";

interface LoginBody {
  phone?: unknown;
  password?: unknown;
  portal?: unknown;
}

export async function POST(request: Request) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const phone = normalizePhone(rawPhone);
  const password = typeof body.password === "string" ? body.password : "";
  const portal =
    body.portal === "admin" || body.portal === "member" ? body.portal : "auto";

  if (!phone || phone.length < 10) {
    return NextResponse.json(
      { error: "Masukkan nomor WhatsApp yang valid (contoh: 081245631235)." },
      { status: 400 }
    );
  }

  if (!password) {
    return NextResponse.json(
      { error: "Password wajib diisi." },
      { status: 400 }
    );
  }

  // Cek Admin / Karyawan jika portal admin atau auto
  if (portal === "admin" || portal === "auto") {
    const admin = await prisma.admin.findUnique({
      where: { phone },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (admin && admin.isActive && admin.passwordHash) {
      if (verifyPassword(password, admin.passwordHash)) {
        const effectiveRole: UserRole =
          admin.role === "karyawan" ? "karyawan" : "admin";
        const redirectTo =
          effectiveRole === "karyawan" ? "/karyawan" : "/orders";
        const cookieCfg = buildSessionCookieConfig({
          userId: admin.id,
          role: effectiveRole,
          phone: admin.phone,
          name: admin.name,
        });
        const response = NextResponse.json({
          user: { id: admin.id, name: admin.name, role: effectiveRole },
          redirectTo,
        });
        response.cookies.set(cookieCfg);
        return response;
      }
      if (portal === "admin") {
        return NextResponse.json(
          { error: "Nomor WhatsApp atau password tidak sesuai." },
          { status: 401 }
        );
      }
    } else if (portal === "admin") {
      return NextResponse.json(
        { error: "Akun staf/admin dengan nomor WhatsApp ini tidak ditemukan." },
        { status: 401 }
      );
    }
  }

  // Cek Member
  if (portal === "member" || portal === "auto") {
    const member = await prisma.member.findUnique({
      where: { phone },
      select: {
        id: true,
        name: true,
        phone: true,
        passwordHash: true,
      },
    });

    if (member && verifyPassword(password, member.passwordHash)) {
      const cookieCfg = buildSessionCookieConfig({
        userId: member.id,
        role: "member",
        phone: member.phone,
        name: member.name,
      });
      const response = NextResponse.json({
        user: { id: member.id, name: member.name, role: "member" },
        redirectTo: "/member",
      });
      response.cookies.set(cookieCfg);
      return response;
    }
  }

  return NextResponse.json(
    { error: "Nomor WhatsApp atau password tidak sesuai." },
    { status: 401 }
  );
}
