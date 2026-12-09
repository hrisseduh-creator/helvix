import { NextResponse } from "next/server";
import {
  PAYMENT_METHODS,
  type PaymentMethod,
} from "@/lib/constants";
import { calculateEarnedPoints } from "@/lib/loyalty";
import { getNextOrderStatus } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

interface UpdateStatusBody {
  settlePayment?: unknown;
  paymentMethod?: unknown;
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    typeof value === "string" &&
    (PAYMENT_METHODS as readonly string[]).includes(value)
  );
}

export async function POST(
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

  let body: UpdateStatusBody = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as UpdateStatusBody;
    }
  } catch {
    return NextResponse.json(
      { error: "Format data request tidak valid." },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      invoiceNo: true,
      customerPhone: true,
      memberId: true,
      status: true,
      total: true,
      paidAmount: true,
      pointsEarned: true,
      paymentStatus: true,
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "Order tidak ditemukan." },
      { status: 404 }
    );
  }

  const next = getNextOrderStatus(order.status);
  if (!next) {
    return NextResponse.json(
      { error: "Order sudah berada pada status akhir (Sudah Diambil)." },
      { status: 400 }
    );
  }

  const shouldSettle = body.settlePayment === true;
  const remaining = Math.max(0, order.total - order.paidAmount);

  if (shouldSettle && remaining > 0 && !isPaymentMethod(body.paymentMethod)) {
    return NextResponse.json(
      { error: "Pilih metode pembayaran untuk pelunasan." },
      { status: 400 }
    );
  }

  const now = new Date();

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.statusLog.create({
        data: {
          orderId: order.id,
          status: next.nextStatus,
          changedAt: now,
        },
      });

      const resolvedMember = order.memberId
        ? { id: order.memberId }
        : await tx.member.findUnique({
            where: { phone: order.customerPhone },
            select: { id: true },
          });

      if (shouldSettle && remaining > 0 && isPaymentMethod(body.paymentMethod)) {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: remaining,
            method: body.paymentMethod,
            paidAt: now,
          },
        });

        let earnedPoints = order.pointsEarned;
        if (earnedPoints === 0 && resolvedMember) {
          earnedPoints = calculateEarnedPoints(order.total);
          if (earnedPoints > 0) {
            await tx.member.update({
              where: { id: resolvedMember.id },
              data: { points: { increment: earnedPoints } },
            });
            await tx.pointTransaction.create({
              data: {
                memberId: resolvedMember.id,
                orderId: order.id,
                points: earnedPoints,
                type: "earn",
                description: `Poin pelunasan order #${order.invoiceNo}`,
              },
            });
          }
        }

        return tx.order.update({
          where: { id: order.id },
          data: {
            status: next.nextStatus,
            paidAmount: order.total,
            paymentStatus: "lunas",
            pointsEarned: earnedPoints,
            ...(!order.memberId && resolvedMember
              ? { memberId: resolvedMember.id }
              : {}),
          },
          select: {
            id: true,
            status: true,
            paidAmount: true,
            paymentStatus: true,
          },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: next.nextStatus,
          ...(!order.memberId && resolvedMember
            ? { memberId: resolvedMember.id }
            : {}),
        },
        select: {
          id: true,
          status: true,
          paidAmount: true,
          paymentStatus: true,
        },
      });
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Gagal memajukan status order:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status order. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
