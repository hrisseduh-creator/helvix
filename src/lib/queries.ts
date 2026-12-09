import { prisma } from "./prisma";
import {
  calculateMemberStampStatus,
  type MemberStampStatus,
} from "./loyalty";
import { summarizeKaryawanPayroll } from "./payroll";

export interface PosHeaderSummary {
  activeOrdersCount: number;
  unpaidTotal: number;
}

export async function getPosHeaderSummary(): Promise<PosHeaderSummary> {
  const [activeOrdersCount, unpaidOrders] = await Promise.all([
    prisma.order.count({
      where: {
        status: {
          not: "diambil",
        },
      },
    }),
    prisma.order.findMany({
      where: {
        paymentStatus: {
          in: ["dp", "bayar_saat_ambil"],
        },
      },
      select: {
        total: true,
        paidAmount: true,
      },
    }),
  ]);

  const unpaidTotal = unpaidOrders.reduce((sum, order) => {
    const remaining = Math.max(0, order.total - order.paidAmount);
    return sum + remaining;
  }, 0);

  return {
    activeOrdersCount,
    unpaidTotal,
  };
}

export interface ServiceDto {
  id: string;
  category: string;
  name: string;
  price: number;
  unit: string;
  sortOrder: number;
}

export async function getActiveServices(): Promise<ServiceDto[]> {
  return prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      category: true,
      name: true,
      price: true,
      unit: true,
      sortOrder: true,
    },
  });
}

export async function getOrderDetailById(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      assignedAdmin: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      items: {
        orderBy: { id: "asc" },
      },
      statusLogs: {
        orderBy: { changedAt: "asc" },
      },
      payments: {
        orderBy: { paidAt: "asc" },
      },
    },
  });
}

export async function getOrdersForBoard() {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      assignedAdmin: {
        select: {
          id: true,
          name: true,
        },
      },
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          serviceName: true,
          qty: true,
          subtotal: true,
        },
      },
      statusLogs: {
        orderBy: { changedAt: "asc" },
        select: {
          status: true,
          changedAt: true,
        },
      },
    },
  });
}

export async function getMemberDashboardData(phone: string) {
  const member = await prisma.member.findUnique({
    where: { phone },
    select: {
      id: true,
      name: true,
      phone: true,
      points: true,
      defaultAddress: true,
      createdAt: true,
      pointLogs: {
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          points: true,
          type: true,
          description: true,
          createdAt: true,
        },
      },
    },
  });

  if (!member) {
    return null;
  }

  const allOrders = await prisma.order.findMany({
    where: {
      OR: [{ memberId: member.id }, { customerPhone: member.phone }],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      invoiceNo: true,
      trackToken: true,
      orderType: true,
      pickupArea: true,
      pickupAddress: true,
      pickupLat: true,
      pickupLng: true,
      pickupSlot: true,
      status: true,
      paymentStatus: true,
      total: true,
      paidAmount: true,
      pointsEarned: true,
      pointsRedeemed: true,
      freeStampsUsed: true,
      estDoneAt: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          serviceName: true,
          unitPrice: true,
          qty: true,
          subtotal: true,
          itemNote: true,
        },
      },
    },
  });

  let completedOrdersCount = 0;
  let completedItemsCount = 0;
  let freeStampsUsedTotal = 0;
  for (const order of allOrders) {
    freeStampsUsedTotal += order.freeStampsUsed;
    if (order.status === "diambil") {
      completedOrdersCount += 1;
      completedItemsCount += order.items.reduce(
        (sum, item) => sum + item.qty,
        0
      );
    }
  }

  const stampStats: MemberStampStatus = calculateMemberStampStatus(
    completedItemsCount,
    freeStampsUsedTotal,
    completedOrdersCount
  );

  return {
    ...member,
    totalOrdersCount: allOrders.length,
    activeOrdersCount: allOrders.filter((o) => o.status !== "diambil").length,
    stampStats,
    orders: allOrders.slice(0, 30),
  };
}

export async function getPublicOrderByToken(trackToken: string) {
  if (!trackToken || trackToken.length < 8) {
    return null;
  }

  return prisma.order.findUnique({
    where: { trackToken },
    select: {
      invoiceNo: true,
      customerName: true,
      orderType: true,
      pickupArea: true,
      pickupSlot: true,
      notes: true,
      estDoneAt: true,
      total: true,
      paidAmount: true,
      pointsRedeemed: true,
      paymentStatus: true,
      status: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          serviceName: true,
          unitPrice: true,
          qty: true,
          subtotal: true,
          itemNote: true,
        },
      },
      statusLogs: {
        orderBy: { changedAt: "asc" },
        select: {
          status: true,
          changedAt: true,
        },
      },
    },
  });
}

export async function getRekapPeriodData(range: { start: Date; end: Date }) {
  const [payments, periodOrders, unpaidOrders] = await Promise.all([
    prisma.payment.findMany({
      where: {
        paidAt: {
          gte: range.start,
          lte: range.end,
        },
      },
      orderBy: { paidAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            invoiceNo: true,
            customerName: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      where: {
        createdAt: {
          gte: range.start,
          lte: range.end,
        },
      },
      select: {
        id: true,
        items: {
          select: {
            qty: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      where: {
        paymentStatus: {
          in: ["dp", "bayar_saat_ambil"],
        },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        invoiceNo: true,
        trackToken: true,
        customerName: true,
        customerPhone: true,
        total: true,
        paidAmount: true,
        paymentStatus: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const orderCount = periodOrders.length;
  const totalItemsCleaned = periodOrders.reduce(
    (sum, order) =>
      sum + order.items.reduce((itemSum, item) => itemSum + item.qty, 0),
    0
  );

  return {
    payments,
    orderCount,
    totalItemsCleaned,
    unpaidOrders: unpaidOrders.filter((o) => o.total - o.paidAmount > 0),
  };
}

export async function getKaryawanDashboardData(employeeId: string) {
  const [availableOrders, myOrders] = await Promise.all([
    prisma.order.findMany({
      where: {
        assignedAdminId: null,
        status: { in: ["diterima", "dicuci", "finishing", "siap_diambil"] },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        invoiceNo: true,
        trackToken: true,
        customerName: true,
        customerPhone: true,
        orderType: true,
        pickupArea: true,
        pickupAddress: true,
        pickupLat: true,
        pickupLng: true,
        pickupSlot: true,
        rackCode: true,
        notes: true,
        total: true,
        paidAmount: true,
        paymentStatus: true,
        status: true,
        estDoneAt: true,
        createdAt: true,
        items: {
          orderBy: { id: "asc" },
          select: {
            id: true,
            serviceName: true,
            unitPrice: true,
            qty: true,
            subtotal: true,
            itemNote: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      where: {
        assignedAdminId: employeeId,
      },
      orderBy: [{ assignedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        invoiceNo: true,
        trackToken: true,
        customerName: true,
        customerPhone: true,
        orderType: true,
        pickupArea: true,
        pickupAddress: true,
        pickupLat: true,
        pickupLng: true,
        pickupSlot: true,
        rackCode: true,
        notes: true,
        total: true,
        paidAmount: true,
        paymentStatus: true,
        status: true,
        estDoneAt: true,
        assignedAt: true,
        payoutId: true,
        payout: {
          select: {
            id: true,
            slipNo: true,
          },
        },
        createdAt: true,
        items: {
          orderBy: { id: "asc" },
          select: {
            id: true,
            serviceName: true,
            unitPrice: true,
            qty: true,
            subtotal: true,
            itemNote: true,
          },
        },
        statusLogs: {
          orderBy: { changedAt: "asc" },
          select: {
            status: true,
            changedAt: true,
          },
        },
      },
    }),
  ]);

  return { availableOrders, myOrders };
}

export async function getKaryawanOrderDetail(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      assignedAdmin: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      payout: {
        select: {
          id: true,
          slipNo: true,
          paidAt: true,
        },
      },
      items: {
        orderBy: { id: "asc" },
      },
      statusLogs: {
        orderBy: { changedAt: "asc" },
      },
      payments: {
        orderBy: { paidAt: "asc" },
      },
    },
  });
}

export interface SalarySlipOrderDto {
  id: string;
  invoiceNo: string;
  customerName: string;
  status: string;
  totalQty: number;
  itemsSummary: string;
  salary: number;
}

export interface SalarySlipDto {
  id: string;
  slipNo: string;
  employeeId: string;
  employeeName: string;
  employeePhone: string;
  itemCount: number;
  ratePerItem: number;
  totalAmount: number;
  periodLabel: string;
  paidByName: string;
  notes: string | null;
  paidAtIso: string;
  orders: SalarySlipOrderDto[];
}

export async function getKaryawanPayrollData(range: { start: Date; end: Date }) {
  const [employees, claimedOrders, payouts] = await Promise.all([
    prisma.admin.findMany({
      where: {
        role: "karyawan",
        isActive: true,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        phone: true,
      },
    }),
    prisma.order.findMany({
      where: {
        assignedAdminId: { not: null },
      },
      orderBy: [{ assignedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        invoiceNo: true,
        customerName: true,
        status: true,
        assignedAdminId: true,
        assignedAt: true,
        payoutId: true,
        createdAt: true,
        items: {
          orderBy: { id: "asc" },
          select: {
            serviceName: true,
            qty: true,
          },
        },
        statusLogs: {
          orderBy: { changedAt: "desc" },
          select: {
            status: true,
            changedAt: true,
          },
        },
      },
    }),
    prisma.karyawanPayout.findMany({
      orderBy: { paidAt: "desc" },
      take: 40,
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        orders: {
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
        },
      },
    }),
  ]);

  const mappedOrders = claimedOrders.map((order) => {
    const readyLog = order.statusLogs.find(
      (log) => log.status === "siap_diambil" || log.status === "diambil"
    );
    const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
    const itemsSummary = order.items
      .map((item) => `${item.qty}x ${item.serviceName}`)
      .join(", ");

    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      customerName: order.customerName,
      status: order.status,
      assignedAdminId: order.assignedAdminId,
      assignedAt: order.assignedAt,
      finishedAt: readyLog?.changedAt ?? null,
      createdAt: order.createdAt,
      payoutId: order.payoutId,
      totalQty,
      itemsSummary,
    };
  });

  const summary = summarizeKaryawanPayroll(employees, mappedOrders, range);

  const mappedSlips: SalarySlipDto[] = payouts.map((slip) => ({
    id: slip.id,
    slipNo: slip.slipNo,
    employeeId: slip.employeeId,
    employeeName: slip.employee.name,
    employeePhone: slip.employee.phone,
    itemCount: slip.itemCount,
    ratePerItem: slip.ratePerItem,
    totalAmount: slip.totalAmount,
    periodLabel: slip.periodLabel,
    paidByName: slip.paidByName,
    notes: slip.notes,
    paidAtIso: slip.paidAt.toISOString(),
    orders: slip.orders.map((ord) => {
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
        salary: totalQty * slip.ratePerItem,
      };
    }),
  }));

  return {
    ...summary,
    slips: mappedSlips,
  };
}

export async function getSalarySlipById(
  id: string
): Promise<SalarySlipDto | null> {
  const slip = await prisma.karyawanPayout.findUnique({
    where: { id },
    include: {
      employee: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      orders: {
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
      },
    },
  });

  if (!slip) {
    return null;
  }

  return {
    id: slip.id,
    slipNo: slip.slipNo,
    employeeId: slip.employeeId,
    employeeName: slip.employee.name,
    employeePhone: slip.employee.phone,
    itemCount: slip.itemCount,
    ratePerItem: slip.ratePerItem,
    totalAmount: slip.totalAmount,
    periodLabel: slip.periodLabel,
    paidByName: slip.paidByName,
    notes: slip.notes,
    paidAtIso: slip.paidAt.toISOString(),
    orders: slip.orders.map((ord) => {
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
        salary: totalQty * slip.ratePerItem,
      };
    }),
  };
}
