import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import {
  CREATE_ORDER_PAYMENT_STATUSES,
  PAYMENT_METHODS,
  type CreateOrderPaymentStatus,
  type PaymentMethod,
} from "@/lib/constants";
import { calculateOrderTotals, calculatePaymentSummary } from "@/lib/calculations";
import { getWibCompactDate, parseWibDateTimeInput } from "@/lib/date";
import { calculateEarnedPoints } from "@/lib/loyalty";
import { isValidWhatsAppPhone, normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { formatInvoiceNo, generateTrackToken } from "@/lib/token";

interface CreateOrderItemBody {
  serviceId?: unknown;
  qty?: unknown;
  itemNote?: unknown;
}

interface CreateOrderBody {
  customerName?: unknown;
  customerPhone?: unknown;
  notes?: unknown;
  estDoneAt?: unknown;
  rackCode?: unknown;
  paymentStatus?: unknown;
  paymentMethod?: unknown;
  dpAmount?: unknown;
  items?: unknown;
}

function isCreateOrderPaymentStatus(
  value: unknown
): value is CreateOrderPaymentStatus {
  return (
    typeof value === "string" &&
    (CREATE_ORDER_PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    typeof value === "string" &&
    (PAYMENT_METHODS as readonly string[]).includes(value)
  );
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Sesi kasir berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json(
      { error: "Format data request tidak valid." },
      { status: 400 }
    );
  }

  const customerName =
    typeof body.customerName === "string" ? body.customerName.trim() : "";
  if (!customerName) {
    return NextResponse.json(
      { error: "Nama pelanggan wajib diisi." },
      { status: 400 }
    );
  }

  const rawPhone =
    typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
  const normalizedPhone = normalizePhone(rawPhone);
  if (!isValidWhatsAppPhone(normalizedPhone)) {
    return NextResponse.json(
      {
        error:
          "Nomor WhatsApp tidak valid. Gunakan format 08... atau 628... (minimal 10 digit).",
      },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal 1 layanan dengan jumlah minimal 1." },
      { status: 400 }
    );
  }

  const requestedItems: Array<{
    serviceId: string;
    qty: number;
    itemNote?: string;
  }> = [];

  for (const rawItem of body.items as CreateOrderItemBody[]) {
    if (
      typeof rawItem.serviceId !== "string" ||
      !rawItem.serviceId.trim() ||
      typeof rawItem.qty !== "number" ||
      !Number.isInteger(rawItem.qty) ||
      rawItem.qty <= 0
    ) {
      continue;
    }
    requestedItems.push({
      serviceId: rawItem.serviceId.trim(),
      qty: rawItem.qty,
      itemNote:
        typeof rawItem.itemNote === "string" ? rawItem.itemNote : undefined,
    });
  }

  if (requestedItems.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal 1 layanan dengan jumlah lebih dari 0." },
      { status: 400 }
    );
  }

  if (!isCreateOrderPaymentStatus(body.paymentStatus)) {
    return NextResponse.json(
      {
        error:
          "Pembayaran hanya tersedia Bayar Awal (Lunas) atau Bayar Akhir (Saat Ambil/Antar).",
      },
      { status: 400 }
    );
  }
  const paymentStatus = body.paymentStatus;

  let paymentMethod: PaymentMethod | null = null;
  if (paymentStatus === "lunas") {
    if (!isPaymentMethod(body.paymentMethod)) {
      return NextResponse.json(
        { error: "Pilih metode pembayaran (Tunai, QRIS, atau Transfer)." },
        { status: 400 }
      );
    }
    paymentMethod = body.paymentMethod;
  }

  const dpAmount =
    typeof body.dpAmount === "number" && Number.isFinite(body.dpAmount)
      ? Math.round(body.dpAmount)
      : 0;

  let estDoneAt: Date | null = null;
  if (typeof body.estDoneAt === "string" && body.estDoneAt.trim()) {
    estDoneAt = parseWibDateTimeInput(body.estDoneAt);
    if (!estDoneAt) {
      return NextResponse.json(
        { error: "Format estimasi selesai tidak valid." },
        { status: 400 }
      );
    }
  }

  const notes =
    typeof body.notes === "string" && body.notes.trim()
      ? body.notes.trim()
      : null;
  const rackCode =
    typeof body.rackCode === "string" && body.rackCode.trim()
      ? body.rackCode.trim().toUpperCase()
      : null;

  const serviceIds = Array.from(new Set(requestedItems.map((i) => i.serviceId)));
  const dbServices = await prisma.service.findMany({
    where: {
      id: { in: serviceIds },
      isActive: true,
    },
  });
  const serviceMap = new Map(dbServices.map((svc) => [svc.id, svc]));

  for (const reqItem of requestedItems) {
    if (!serviceMap.has(reqItem.serviceId)) {
      return NextResponse.json(
        { error: "Salah satu layanan tidak ditemukan atau tidak aktif." },
        { status: 400 }
      );
    }
  }

  const totals = calculateOrderTotals(
    requestedItems.map((reqItem) => {
      const svc = serviceMap.get(reqItem.serviceId)!;
      return {
        serviceId: svc.id,
        serviceName: svc.name,
        unitPrice: svc.price,
        qty: reqItem.qty,
        itemNote: reqItem.itemNote,
      };
    })
  );

  const paymentSummary = calculatePaymentSummary(
    totals.total,
    paymentStatus,
    dpAmount
  );
  if (!paymentSummary.isValid) {
    return NextResponse.json(
      { error: paymentSummary.errorMessage ?? "Data pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const now = new Date();
  const compactDate = getWibCompactDate(now);
  const invoicePrefix = `HLX-${compactDate}-`;

  try {
    let createdOrder: { id: string; invoiceNo: string; trackToken: string } | null = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        createdOrder = await prisma.$transaction(async (tx) => {
          const ordersToday = await tx.order.findMany({
            where: {
              invoiceNo: {
                startsWith: invoicePrefix,
              },
            },
            select: {
              invoiceNo: true,
            },
          });

          let maxSeq = 0;
          for (const row of ordersToday) {
            const suffix = row.invoiceNo.slice(invoicePrefix.length);
            const parsedSeq = Number.parseInt(suffix, 10);
            if (Number.isFinite(parsedSeq) && parsedSeq > maxSeq) {
              maxSeq = parsedSeq;
            }
          }

          const invoiceNo = formatInvoiceNo(compactDate, maxSeq + 1);
          const trackToken = generateTrackToken();

          const linkedMember = await tx.member.findUnique({
            where: { phone: normalizedPhone },
            select: { id: true },
          });

          const earnedPoints =
            linkedMember && paymentStatus === "lunas"
              ? calculateEarnedPoints(totals.total)
              : 0;

          const created = await tx.order.create({
            data: {
              invoiceNo,
              trackToken,
              customerName,
              customerPhone: normalizedPhone,
              memberId: linkedMember?.id ?? null,
              notes,
              estDoneAt,
              rackCode,
              total: totals.total,
              paidAmount: paymentSummary.paidAmount,
              pointsEarned: earnedPoints,
              paymentStatus,
              status: "diterima",
              createdAt: now,
              items: {
                create: totals.items.map((item) => ({
                  serviceId: item.serviceId,
                  serviceName: item.serviceName,
                  unitPrice: item.unitPrice,
                  qty: item.qty,
                  subtotal: item.subtotal,
                  itemNote: item.itemNote,
                })),
              },
              statusLogs: {
                create: {
                  status: "diterima",
                  changedAt: now,
                },
              },
              ...(paymentSummary.paidAmount > 0 && paymentMethod
                ? {
                    payments: {
                      create: {
                        amount: paymentSummary.paidAmount,
                        method: paymentMethod,
                        paidAt: now,
                      },
                    },
                  }
                : {}),
            },
            select: {
              id: true,
              invoiceNo: true,
              trackToken: true,
            },
          });

          if (linkedMember && earnedPoints > 0) {
            await tx.member.update({
              where: { id: linkedMember.id },
              data: { points: { increment: earnedPoints } },
            });
            await tx.pointTransaction.create({
              data: {
                memberId: linkedMember.id,
                orderId: created.id,
                points: earnedPoints,
                type: "earn",
                description: `Poin order lunas #${invoiceNo}`,
              },
            });
          }

          return created;
        });
        break;
      } catch (err) {
        const isUniqueRetry =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002" &&
          attempt < maxAttempts;
        if (!isUniqueRetry) {
          throw err;
        }
      }
    }

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (error) {
    console.error("Gagal menyimpan order baru:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan order. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
