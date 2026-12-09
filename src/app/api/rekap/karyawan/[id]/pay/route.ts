import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { formatTanggalWIB, getWibCompactDate } from "@/lib/date";
import {
  KARYAWAN_RATE_PER_ITEM,
  calculateKaryawanSalary,
  formatSalarySlipNo,
} from "@/lib/payroll";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

interface PaySalaryBody {
  periodLabel?: unknown;
  notes?: unknown;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Sesi admin berakhir. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { id: employeeId } = await context.params;

  let body: PaySalaryBody = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as PaySalaryBody;
    }
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const employee = await prisma.admin.findUnique({
    where: { id: employeeId },
    select: {
      id: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  if (!employee || employee.role !== "karyawan" || !employee.isActive) {
    return NextResponse.json(
      { error: "Akun karyawan tidak ditemukan atau tidak aktif." },
      { status: 404 }
    );
  }

  const now = new Date();
  const compactDate = getWibCompactDate(now);
  const slipPrefix = `SLIP-${compactDate}-`;
  const periodLabel =
    typeof body.periodLabel === "string" && body.periodLabel.trim()
      ? body.periodLabel.trim()
      : formatTanggalWIB(now, { includeTime: false });
  const notes =
    typeof body.notes === "string" && body.notes.trim()
      ? body.notes.trim()
      : null;

  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const slip = await prisma.$transaction(async (tx) => {
          const unpaidOrders = await tx.order.findMany({
            where: {
              assignedAdminId: employee.id,
              status: { in: ["siap_diambil", "diambil"] },
              payoutId: null,
            },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              invoiceNo: true,
              customerName: true,
              status: true,
              items: {
                orderBy: { id: "asc" },
                select: {
                  serviceName: true,
                  qty: true,
                },
              },
            },
          });

          const itemCount = unpaidOrders.reduce(
            (sum, ord) =>
              sum + ord.items.reduce((itemSum, it) => itemSum + it.qty, 0),
            0
          );

          if (unpaidOrders.length === 0 || itemCount === 0) {
            throw new Error("NO_UNPAID_SALARY");
          }

          const totalAmount = calculateKaryawanSalary(itemCount);

          const todaySlips = await tx.karyawanPayout.findMany({
            where: { slipNo: { startsWith: slipPrefix } },
            select: { slipNo: true },
          });
          let maxSeq = 0;
          for (const row of todaySlips) {
            const parsed = Number.parseInt(
              row.slipNo.slice(slipPrefix.length),
              10
            );
            if (Number.isFinite(parsed) && parsed > maxSeq) {
              maxSeq = parsed;
            }
          }

          const slipNo = formatSalarySlipNo(compactDate, maxSeq + 1);

          const createdPayout = await tx.karyawanPayout.create({
            data: {
              slipNo,
              employeeId: employee.id,
              itemCount,
              ratePerItem: KARYAWAN_RATE_PER_ITEM,
              totalAmount,
              periodLabel,
              paidByName: session.name,
              notes,
              paidAt: now,
            },
          });

          const orderIds = unpaidOrders.map((o) => o.id);
          const updated = await tx.order.updateMany({
            where: {
              id: { in: orderIds },
              payoutId: null,
            },
            data: {
              payoutId: createdPayout.id,
            },
          });

          if (updated.count !== orderIds.length) {
            throw new Error("CONCURRENT_PAYOUT");
          }

          return {
            id: createdPayout.id,
            slipNo: createdPayout.slipNo,
            employeeId: employee.id,
            employeeName: employee.name,
            employeePhone: employee.phone,
            itemCount,
            ratePerItem: KARYAWAN_RATE_PER_ITEM,
            totalAmount,
            periodLabel,
            paidByName: session.name,
            notes,
            paidAtIso: createdPayout.paidAt.toISOString(),
            orders: unpaidOrders.map((ord) => {
              const totalQty = ord.items.reduce((s, it) => s + it.qty, 0);
              return {
                id: ord.id,
                invoiceNo: ord.invoiceNo,
                customerName: ord.customerName,
                status: ord.status,
                totalQty,
                itemsSummary: ord.items
                  .map((it) => `${it.qty}x ${it.serviceName}`)
                  .join(", "),
                salary: calculateKaryawanSalary(totalQty),
              };
            }),
          };
        });

        return NextResponse.json({ slip }, { status: 201 });
      } catch (err) {
        const isRetry =
          (err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002" &&
            attempt < 3) ||
          (err instanceof Error &&
            err.message === "CONCURRENT_PAYOUT" &&
            attempt < 3);
        if (!isRetry) {
          throw err;
        }
      }
    }

    return NextResponse.json(
      { error: "Terjadi konflik saat membuat slip gaji. Coba lagi." },
      { status: 409 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "NO_UNPAID_SALARY") {
      return NextResponse.json(
        {
          error:
            "Tidak ada item selesai yang menunggu pembayaran gaji untuk karyawan ini.",
        },
        { status: 400 }
      );
    }
    console.error("Gagal mencatat pembayaran gaji karyawan:", error);
    return NextResponse.json(
      { error: "Gagal mencatat pembayaran gaji. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
