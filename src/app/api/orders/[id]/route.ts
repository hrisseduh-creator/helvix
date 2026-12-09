import { NextResponse } from "next/server";
import { parseWibDateTimeInput } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

interface UpdateOrderMetaBody {
  rackCode?: unknown;
  notes?: unknown;
  estDoneAt?: unknown;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Sesi kasir berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let body: UpdateOrderMetaBody;
  try {
    body = (await request.json()) as UpdateOrderMetaBody;
  } catch {
    return NextResponse.json(
      { error: "Format data request tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.order.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Order tidak ditemukan." },
      { status: 404 }
    );
  }

  const data: {
    rackCode?: string | null;
    notes?: string | null;
    estDoneAt?: Date | null;
  } = {};

  if ("rackCode" in body) {
    if (body.rackCode === null || body.rackCode === "") {
      data.rackCode = null;
    } else if (typeof body.rackCode === "string") {
      const trimmed = body.rackCode.trim().toUpperCase();
      data.rackCode = trimmed || null;
    } else {
      return NextResponse.json(
        { error: "Format kode rak tidak valid." },
        { status: 400 }
      );
    }
  }

  if ("notes" in body) {
    if (body.notes === null || body.notes === "") {
      data.notes = null;
    } else if (typeof body.notes === "string") {
      const trimmed = body.notes.trim();
      data.notes = trimmed || null;
    } else {
      return NextResponse.json(
        { error: "Format catatan tidak valid." },
        { status: 400 }
      );
    }
  }

  if ("estDoneAt" in body) {
    if (body.estDoneAt === null || body.estDoneAt === "") {
      data.estDoneAt = null;
    } else if (typeof body.estDoneAt === "string") {
      const parsed = parseWibDateTimeInput(body.estDoneAt);
      if (!parsed) {
        return NextResponse.json(
          { error: "Format estimasi selesai tidak valid." },
          { status: 400 }
        );
      }
      data.estDoneAt = parsed;
    } else {
      return NextResponse.json(
        { error: "Format estimasi selesai tidak valid." },
        { status: 400 }
      );
    }
  }

  try {
    const updated = await prisma.order.update({
      where: { id },
      data,
      select: {
        id: true,
        rackCode: true,
        notes: true,
        estDoneAt: true,
      },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Gagal memperbarui detail order:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data order. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
