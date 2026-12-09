import { NextResponse } from "next/server";
import { ORDER_STATUS_META, type OrderStatus } from "@/lib/constants";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

interface LookupBody {
  phone?: unknown;
  token?: unknown;
}

export async function POST(request: Request) {
  let body: LookupBody;
  try {
    body = (await request.json()) as LookupBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  // Opsi 1: Cek langsung pakai Token / Link Tracking jika diisi
  if (typeof body.token === "string" && body.token.trim()) {
    const raw = body.token.trim();
    const match = /\/track\/([A-Za-z0-9_-]{8,64})/.exec(raw);
    const token = match ? match[1] : raw;

    const order = await prisma.order.findUnique({
      where: { trackToken: token },
      select: {
        invoiceNo: true,
        trackToken: true,
        customerName: true,
        status: true,
        paymentStatus: true,
        total: true,
        paidAmount: true,
        orderType: true,
        pickupArea: true,
        estDoneAt: true,
        createdAt: true,
        items: {
          orderBy: { id: "asc" },
          select: { serviceName: true, qty: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Token tracking tidak ditemukan." },
        { status: 404 }
      );
    }

    const meta =
      ORDER_STATUS_META[order.status as OrderStatus] ??
      ORDER_STATUS_META.diterima;

    return NextResponse.json({
      orders: [
        {
          invoiceNo: order.invoiceNo,
          trackToken: order.trackToken,
          firstName: order.customerName.split(" ")[0] || "Pelanggan",
          status: order.status,
          statusLabel: meta.trackingLabel,
          paymentStatus: order.paymentStatus,
          total: order.total,
          paidAmount: order.paidAmount,
          orderType: order.orderType,
          pickupArea: order.pickupArea,
          estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
          createdAtIso: order.createdAt.toISOString(),
          itemsSummary: order.items
            .map((i) => `${i.qty}x ${i.serviceName}`)
            .join(", "),
        },
      ],
    });
  }

  // Opsi 2 (Utama): Cek status pesanan menggunakan No. WA (contoh: 081245631235)
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const normalizedPhone = normalizePhone(rawPhone);
  if (!isValidWhatsAppPhone(normalizedPhone)) {
    return NextResponse.json(
      {
        error:
          "Format nomor WhatsApp tidak valid. Gunakan format seperti 081245631235.",
      },
      { status: 400 }
    );
  }

  const orders = await prisma.order.findMany({
    where: { customerPhone: normalizedPhone },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      invoiceNo: true,
      trackToken: true,
      customerName: true,
      status: true,
      paymentStatus: true,
      total: true,
      paidAmount: true,
      orderType: true,
      pickupArea: true,
      estDoneAt: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: { serviceName: true, qty: true },
      },
    },
  });

  if (orders.length === 0) {
    return NextResponse.json(
      {
        error:
          "Belum ditemukan pesanan dengan nomor WhatsApp tersebut.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    orders: orders.map((order) => {
      const meta =
        ORDER_STATUS_META[order.status as OrderStatus] ??
        ORDER_STATUS_META.diterima;
      return {
        invoiceNo: order.invoiceNo,
        trackToken: order.trackToken,
        firstName: order.customerName.split(" ")[0] || "Pelanggan",
        status: order.status,
        statusLabel: meta.trackingLabel,
        paymentStatus: order.paymentStatus,
        total: order.total,
        paidAmount: order.paidAmount,
        orderType: order.orderType,
        pickupArea: order.pickupArea,
        estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
        createdAtIso: order.createdAt.toISOString(),
        itemsSummary: order.items
          .map((i) => `${i.qty}x ${i.serviceName}`)
          .join(", "),
      };
    }),
  });
}
