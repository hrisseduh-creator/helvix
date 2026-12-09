export const KARYAWAN_RATE_PER_ITEM = 15000;

export const KARYAWAN_COMPLETED_STATUSES = [
  "siap_diambil",
  "diambil",
] as const;

export const KARYAWAN_NEXT_STAGE: Record<
  string,
  {
    nextStatus: "dicuci" | "finishing" | "siap_diambil" | "diambil";
    actionLabel: string;
  } | undefined
> = {
  diterima: {
    nextStatus: "dicuci",
    actionLabel: "Mulai Cuci",
  },
  dicuci: {
    nextStatus: "finishing",
    actionLabel: "Masuk Finishing",
  },
  finishing: {
    nextStatus: "siap_diambil",
    actionLabel: "Tandai Siap Diambil / Diantar",
  },
  siap_diambil: {
    nextStatus: "diambil",
    actionLabel: "Selesai Diantar / Sudah Diambil",
  },
};

export interface KaryawanEmployeeInput {
  id: string;
  name: string;
  phone: string;
}

export interface KaryawanOrderPayrollInput {
  id: string;
  invoiceNo: string;
  customerName: string;
  status: string;
  assignedAdminId: string | null;
  assignedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
  payoutId: string | null;
  totalQty: number;
  itemsSummary: string;
}

export interface KaryawanPayrollOrderSummary {
  id: string;
  invoiceNo: string;
  customerName: string;
  status: string;
  totalQty: number;
  itemsSummary: string;
  salary: number;
  payoutId: string | null;
  finishedAtIso: string | null;
}

export interface KaryawanPayrollRow {
  employeeId: string;
  name: string;
  phone: string;
  ratePerItem: number;
  periodOrderCount: number;
  periodCompletedItems: number;
  periodSalary: number;
  unpaidCompletedItems: number;
  unpaidSalary: number;
  paidCompletedItems: number;
  paidSalary: number;
  inProgressOrderCount: number;
  inProgressItems: number;
  estimatedInProgressSalary: number;
  allTimeCompletedItems: number;
  allTimeSalary: number;
  periodOrders: KaryawanPayrollOrderSummary[];
  unpaidOrders: KaryawanPayrollOrderSummary[];
}

export function isKaryawanWorkCompleted(status: string): boolean {
  return (KARYAWAN_COMPLETED_STATUSES as readonly string[]).includes(status);
}

export function getKaryawanNextStage(status: string) {
  return KARYAWAN_NEXT_STAGE[status] ?? null;
}

export function calculateKaryawanSalary(itemQty: number): number {
  const safeQty = Math.max(0, Math.trunc(itemQty));
  return safeQty * KARYAWAN_RATE_PER_ITEM;
}

export function formatSalarySlipNo(compactWibDate: string, seq: number): string {
  const safeSeq = Math.max(1, Math.trunc(seq)).toString().padStart(3, "0");
  return `SLIP-${compactWibDate}-${safeSeq}`;
}

/**
 * Summarize employee payroll based on Rp 15.000 per finished item
 * (order status "siap_diambil" or "diambil") within an optional WIB date range,
 * separating unpaid vs already-paid (payoutId !== null) items, active workload,
 * and all-time totals.
 */
export function summarizeKaryawanPayroll(
  employees: KaryawanEmployeeInput[],
  orders: KaryawanOrderPayrollInput[],
  range?: { start: Date; end: Date }
): {
  employees: KaryawanPayrollRow[];
  totalPeriodItems: number;
  totalPeriodSalary: number;
  totalUnpaidItems: number;
  totalUnpaidSalary: number;
  totalPaidItems: number;
  totalPaidSalary: number;
  totalInProgressItems: number;
  totalAllTimeItems: number;
  totalAllTimeSalary: number;
} {
  const rows: KaryawanPayrollRow[] = employees.map((emp) => {
    const owned = orders.filter((o) => o.assignedAdminId === emp.id);

    let periodOrderCount = 0;
    let periodCompletedItems = 0;
    let unpaidCompletedItems = 0;
    let paidCompletedItems = 0;
    let inProgressOrderCount = 0;
    let inProgressItems = 0;
    let allTimeCompletedItems = 0;

    const periodOrders: KaryawanPayrollOrderSummary[] = [];
    const unpaidOrders: KaryawanPayrollOrderSummary[] = [];

    for (const order of owned) {
      const qty = Math.max(0, Math.trunc(order.totalQty));
      if (isKaryawanWorkCompleted(order.status)) {
        allTimeCompletedItems += qty;
        const effectiveDate =
          order.finishedAt ?? order.assignedAt ?? order.createdAt;
        const salary = calculateKaryawanSalary(qty);

        const summaryRow: KaryawanPayrollOrderSummary = {
          id: order.id,
          invoiceNo: order.invoiceNo,
          customerName: order.customerName,
          status: order.status,
          totalQty: qty,
          itemsSummary: order.itemsSummary,
          salary,
          payoutId: order.payoutId,
          finishedAtIso: effectiveDate.toISOString(),
        };

        if (order.payoutId) {
          paidCompletedItems += qty;
        } else {
          unpaidCompletedItems += qty;
          unpaidOrders.push(summaryRow);
        }

        const inRange =
          !range ||
          (effectiveDate.getTime() >= range.start.getTime() &&
            effectiveDate.getTime() <= range.end.getTime());

        if (inRange) {
          periodOrderCount += 1;
          periodCompletedItems += qty;
          periodOrders.push(summaryRow);
        }
      } else {
        inProgressOrderCount += 1;
        inProgressItems += qty;
      }
    }

    return {
      employeeId: emp.id,
      name: emp.name,
      phone: emp.phone,
      ratePerItem: KARYAWAN_RATE_PER_ITEM,
      periodOrderCount,
      periodCompletedItems,
      periodSalary: calculateKaryawanSalary(periodCompletedItems),
      unpaidCompletedItems,
      unpaidSalary: calculateKaryawanSalary(unpaidCompletedItems),
      paidCompletedItems,
      paidSalary: calculateKaryawanSalary(paidCompletedItems),
      inProgressOrderCount,
      inProgressItems,
      estimatedInProgressSalary: calculateKaryawanSalary(inProgressItems),
      allTimeCompletedItems,
      allTimeSalary: calculateKaryawanSalary(allTimeCompletedItems),
      periodOrders,
      unpaidOrders,
    };
  });

  const totalPeriodItems = rows.reduce((s, r) => s + r.periodCompletedItems, 0);
  const totalPeriodSalary = rows.reduce((s, r) => s + r.periodSalary, 0);
  const totalUnpaidItems = rows.reduce((s, r) => s + r.unpaidCompletedItems, 0);
  const totalUnpaidSalary = rows.reduce((s, r) => s + r.unpaidSalary, 0);
  const totalPaidItems = rows.reduce((s, r) => s + r.paidCompletedItems, 0);
  const totalPaidSalary = rows.reduce((s, r) => s + r.paidSalary, 0);
  const totalInProgressItems = rows.reduce((s, r) => s + r.inProgressItems, 0);
  const totalAllTimeItems = rows.reduce(
    (s, r) => s + r.allTimeCompletedItems,
    0
  );
  const totalAllTimeSalary = rows.reduce((s, r) => s + r.allTimeSalary, 0);

  return {
    employees: rows,
    totalPeriodItems,
    totalPeriodSalary,
    totalUnpaidItems,
    totalUnpaidSalary,
    totalPaidItems,
    totalPaidSalary,
    totalInProgressItems,
    totalAllTimeItems,
    totalAllTimeSalary,
  };
}
