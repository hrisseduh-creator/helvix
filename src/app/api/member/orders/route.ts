import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { calculateOrderTotals } from "@/lib/calculations";
import { PICKUP_AREAS, PICKUP_SLOTS } from "@/lib/constants";
import { getWibCompactDate } from "@/lib/date";
import {
  calculateMemberOrderPricing,
  calculateMemberStampStatus,
} from "@/lib/loyalty";
import { inferMadiunPickupArea, isValidMadiunCoord } from "@/lib/map";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { formatInvoiceNo, generateTrackToken } from "@/lib/token";

interface MemberOrderItemBody {
  serviceId?: unknown;
  qty?: unknown;
}

interface MemberOrderBody {
  items?: unknown;
  pickupArea?: unknown;
  pickupAddress?: unknown;
  pickupLat?: unknown;
  pickupLng?: unknown;
  pickupSlot?: unknown;
  notes?: unknown;
  redeemPoints?: unknown;
  useFreeVoucher?: unknown;
  saveDefaultAddress?: unknown;
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu untuk order dari rumah." },
      { status: 401 }
    );
  }

  let body: MemberOrderBody;
  try {
    body = (await request.json()) as MemberOrderBody;
  } catch {
    return NextResponse.json(
      { error: "Format data permintaan tidak valid." },
      { status: 400 }
    );
  }

  const pickupLat = isValidMadiunCoord(body.pickupLat, body.pickupLng)
    ? (body.pickupLat as number)
    : null;
  const pickupLng = isValidMadiunCoord(body.pickupLat, body.pickupLng)
    ? (body.pickupLng as number)
    : null;

  const rawArea =
    typeof body.pickupArea === "string" ? body.pickupArea.trim() : "";
  const pickupArea = (PICKUP_AREAS as readonly string[]).includes(rawArea)
    ? rawArea
    : pickupLat !== null && pickupLng !== null
      ? inferMadiunPickupArea(pickupLat, pickupLng)
      : "Kota Madiun";

  const pickupAddress =
    typeof body.pickupAddress === "string" ? body.pickupAddress.trim() : "";
  if (!pickupAddress || pickupAddress.length < 8) {
    return NextResponse.json(
      {
        error:
          "Masukkan alamat lengkap penjemputan (minimal nama jalan/gang & patokan).",
      },
      { status: 400 }
    );
  }

  const pickupSlot =
    typeof body.pickupSlot === "string" ? body.pickupSlot.trim() : "";
  if (!(PICKUP_SLOTS as readonly string[]).includes(pickupSlot)) {
    return NextResponse.json(
      { error: "Pilih jadwal penjemputan (Pagi, Siang, atau Sore)." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal 1 layanan cuci satuan." },
      { status: 400 }
    );
  }

  const requestedItems: Array<{ serviceId: string; qty: number }> = [];
  for (const raw of body.items as MemberOrderItemBody[]) {
    if (
      typeof raw.serviceId === "string" &&
      raw.serviceId.trim() &&
      typeof raw.qty === "number" &&
      Number.isInteger(raw.qty) &&
      raw.qty > 0
    ) {
      requestedItems.push({ serviceId: raw.serviceId.trim(), qty: raw.qty });
    }
  }

  if (requestedItems.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal 1 layanan dengan jumlah lebih dari 0." },
      { status: 400 }
    );
  }

  const serviceIds = Array.from(new Set(requestedItems.map((i) => i.serviceId)));
  const dbServices = await prisma.service.findMany({
    where: { id: { in: serviceIds }, isActive: true },
  });
  const serviceMap = new Map(dbServices.map((s) => [s.id, s]));

  for (const reqItem of requestedItems) {
    if (!serviceMap.has(reqItem.serviceId)) {
      return NextResponse.json(
        { error: "Layanan tidak ditemukan atau tidak aktif." },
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
      };
    })
  );

  const requestedPoints =
    typeof body.redeemPoints === "number" && Number.isFinite(body.redeemPoints)
      ? Math.max(0, Math.trunc(body.redeemPoints))
      : 0;
  const notes =
    typeof body.notes === "string" && body.notes.trim()
      ? body.notes.trim()
      : null;
  const useFreeVoucher = body.useFreeVoucher === true;
  const saveDefaultAddress = body.saveDefaultAddress === true;

  const member = await prisma.member.findUnique({
    where: { phone: session.phone },
    select: { id: true, name: true, phone: true, points: true },
  });
  if (!member) {
    return NextResponse.json(
      {
        error:
          "Fitur order pickup khusus akun Member. Daftar member menggunakan nomor WA Anda.",
      },
      { status: 403 }
    );
  }

  const now = new Date();
  const compactDate = getWibCompactDate(now);
  const invoicePrefix = `HLX-${compactDate}-`;
  const estDoneAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  try {
    let createdOrder: {
      id: string;
      invoiceNo: string;
      trackToken: string;
      total: number;
      pointsRedeemed: number;
    } | null = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        createdOrder = await prisma.$transaction(async (tx) => {
          const freshMember = await tx.member.findUniqueOrThrow({
            where: { id: member.id },
            select: { id: true, name: true, phone: true, points: true },
          });

          const memberOrderHistory = await tx.order.findMany({
            where: {
              OR: [
                { memberId: freshMember.id },
                { customerPhone: freshMember.phone },
              ],
            },
            select: {
              status: true,
              freeStampsUsed: true,
              items: { select: { qty: true } },
            },
          });

          let completedOrdersCount = 0;
          let completedItemsCount = 0;
          let freeStampsUsedTotal = 0;
          for (const row of memberOrderHistory) {
            freeStampsUsedTotal += row.freeStampsUsed;
            if (row.status === "diambil") {
              completedOrdersCount += 1;
              completedItemsCount += row.items.reduce(
                (sum, item) => sum + item.qty,
                0
              );
            }
          }

          const stampStatus = calculateMemberStampStatus(
            completedItemsCount,
            freeStampsUsedTotal,
            completedOrdersCount
          );

          if (useFreeVoucher && stampStatus.availableFreeVouchers <= 0) {
            throw new Error("NO_FREE_VOUCHER");
          }

          const pricing = calculateMemberOrderPricing({
            subtotal: totals.total,
            availableFreeVouchers: stampStatus.availableFreeVouchers,
            useFreeVoucher,
            availablePoints: freshMember.points,
            requestedPoints,
          });

          const ordersToday = await tx.order.findMany({
            where: { invoiceNo: { startsWith: invoicePrefix } },
            select: { invoiceNo: true },
          });
          let maxSeq = 0;
          for (const row of ordersToday) {
            const parsedSeq = Number.parseInt(
              row.invoiceNo.slice(invoicePrefix.length),
              10
            );
            if (Number.isFinite(parsedSeq) && parsedSeq > maxSeq) {
              maxSeq = parsedSeq;
            }
          }

          const invoiceNo = formatInvoiceNo(compactDate, maxSeq + 1);
          const trackToken = generateTrackToken();

          if (pricing.redeemedPoints > 0) {
            const dec = await tx.member.updateMany({
              where: {
                id: freshMember.id,
                points: { gte: pricing.redeemedPoints },
              },
              data: {
                points: { decrement: pricing.redeemedPoints },
                ...(saveDefaultAddress ? { defaultAddress: pickupAddress } : {}),
              },
            });
            if (dec.count === 0) {
              throw new Error("INSUFFICIENT_POINTS");
            }
          } else if (saveDefaultAddress) {
            await tx.member.update({
              where: { id: freshMember.id },
              data: { defaultAddress: pickupAddress },
            });
          }

          const noteTags: string[] = [];
          if (notes) noteTags.push(notes);
          if (pricing.freeVoucherDiscount > 0) {
            noteTags.push(
              `Pakai Voucher Cuci Gratis 5+1 (-Rp ${pricing.freeVoucherDiscount.toLocaleString("id-ID")})`
            );
          }
          if (pricing.pointDiscountAmount > 0) {
            noteTags.push(`Tukar ${pricing.redeemedPoints} poin`);
          }

          const created = await tx.order.create({
            data: {
              invoiceNo,
              trackToken,
              customerName: freshMember.name,
              customerPhone: freshMember.phone,
              memberId: freshMember.id,
              orderType: "pickup",
              pickupArea,
              pickupAddress,
              pickupLat,
              pickupLng,
              pickupSlot,
              notes: noteTags.length > 0 ? noteTags.join(" • ") : null,
              estDoneAt,
              total: pricing.finalTotal,
              paidAmount: 0,
              pointsRedeemed: pricing.redeemedPoints,
              freeStampsUsed: pricing.freeStampsUsed,
              paymentStatus:
                pricing.finalTotal === 0 ? "lunas" : "bayar_saat_ambil",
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
            },
            select: {
              id: true,
              invoiceNo: true,
              trackToken: true,
              total: true,
              pointsRedeemed: true,
            },
          });

          if (pricing.redeemedPoints > 0) {
            await tx.pointTransaction.create({
              data: {
                memberId: freshMember.id,
                orderId: created.id,
                points: -pricing.redeemedPoints,
                type: "redeem",
                description: `Tukar poin pada order pickup #${invoiceNo}`,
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
          attempt < 3;
        if (!isUniqueRetry) {
          throw err;
        }
      }
    }

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "NO_FREE_VOUCHER") {
      return NextResponse.json(
        { error: "Voucher Cuci Gratis 5+1 belum tersedia." },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "INSUFFICIENT_POINTS") {
      return NextResponse.json(
        { error: "Saldo poin member tidak mencukupi." },
        { status: 400 }
      );
    }
    console.error("Gagal membuat order pickup member:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan order pickup. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
