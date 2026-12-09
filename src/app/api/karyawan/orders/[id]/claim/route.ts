import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || (session.role !== "karyawan" && session.role !== "admin")) {
    return NextResponse.json(
      { error: "Sesi karyawan berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  const existing = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      invoiceNo: true,
      status: true,
      assignedAdminId: true,
    },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (existing.status === "diambil") {
    return NextResponse.json(
      { error: "Pesanan ini sudah selesai diambil pelanggan." },
      { status: 400 }
    );
  }

  if (existing.assignedAdminId) {
    return NextResponse.json(
      { error: "Pesanan ini sudah diambil oleh karyawan lain." },
      { status: 409 }
    );
  }

  const now = new Date();
  const claimed = await prisma.order.updateMany({
    where: {
      id,
      assignedAdminId: null,
      status: { not: "diambil" },
    },
    data: {
      assignedAdminId: session.userId,
      assignedAt: now,
    },
  });

  if (claimed.count === 0) {
    return NextResponse.json(
      { error: "Pesanan baru saja diambil karyawan lain. Muat ulang daftar." },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    orderId: id,
    assignedAdminId: session.userId,
    assignedAt: now.toISOString(),
  });
}
