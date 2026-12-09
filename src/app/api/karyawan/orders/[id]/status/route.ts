import { NextResponse } from "next/server";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/constants";
import { calculateEarnedPoints } from "@/lib/loyalty";
import { getKaryawanNextStage } from "@/lib/payroll";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

interface KaryawanUpdateStatusBody {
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
  if (!session || (session.role !== "karyawan" && session.role !== "admin")) {
    return NextResponse.json(
      { error: "Sesi karyawan berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let body: KaryawanUpdateStatusBody = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as KaryawanUpdateStatusBody;
    }
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      invoiceNo: true,
      status: true,
      customerPhone: true,
      memberId: true,
      assignedAdminId: true,
      total: true,
      paidAmount: true,
      pointsEarned: true,
      paymentStatus: true,
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (session.role === "karyawan" && order.assignedAdminId !== session.userId) {
    return NextResponse.json(
      {
        error:
          "Pesanan ini bukan tugas Anda. Ambil pesanan yang tersedia terlebih dahulu.",
      },
      { status: 403 }
    );
  }

  const next = getKaryawanNextStage(order.status);
  if (!next) {
    return NextResponse.json(
      {
        error:
          "Pesanan sudah berada pada status akhir (Sudah Diambil / Diantar).",
      },
      { status: 400 }
    );
  }

  const shouldSettle = body.settlePayment === true;
  const remaining = Math.max(0, order.total - order.paidAmount);

  if (shouldSettle && remaining > 0 && !isPaymentMethod(body.paymentMethod)) {
    return NextResponse.json(
      { error: "Pilih metode pembayaran saat pengantaran/pelunasan." },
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
                description: `Poin pelunasan antar order #${order.invoiceNo}`,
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
    console.error("Karyawan gagal memperbarui status:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui progres pesanan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
