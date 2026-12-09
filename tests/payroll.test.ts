import test from "node:test";
import assert from "node:assert/strict";
import {
  KARYAWAN_RATE_PER_ITEM,
  calculateKaryawanSalary,
  formatSalarySlipNo,
  getKaryawanNextStage,
  isKaryawanWorkCompleted,
  summarizeKaryawanPayroll,
} from "../src/lib/payroll";

test("calculateKaryawanSalary dan formatSalarySlipNo menghitung upah & format slip dengan tepat", () => {
  assert.equal(KARYAWAN_RATE_PER_ITEM, 15000);
  assert.equal(calculateKaryawanSalary(0), 0);
  assert.equal(calculateKaryawanSalary(1), 15000);
  assert.equal(calculateKaryawanSalary(3), 45000);
  assert.equal(calculateKaryawanSalary(-2), 0);
  assert.equal(formatSalarySlipNo("20261209", 1), "SLIP-20261209-001");
  assert.equal(formatSalarySlipNo("20261209", 14), "SLIP-20261209-014");
});

test("getKaryawanNextStage mengarahkan tahapan pengerjaan karyawan hingga diambil (antar selesai)", () => {
  assert.equal(getKaryawanNextStage("diterima")?.nextStatus, "dicuci");
  assert.equal(getKaryawanNextStage("dicuci")?.nextStatus, "finishing");
  assert.equal(getKaryawanNextStage("finishing")?.nextStatus, "siap_diambil");
  assert.equal(getKaryawanNextStage("siap_diambil")?.nextStatus, "diambil");
  assert.equal(getKaryawanNextStage("diambil"), null);
  assert.equal(isKaryawanWorkCompleted("siap_diambil"), true);
  assert.equal(isKaryawanWorkCompleted("diambil"), true);
  assert.equal(isKaryawanWorkCompleted("dicuci"), false);
});

test("summarizeKaryawanPayroll memisahkan gaji belum dibayar, sudah dibayar, dan in-progress", () => {
  const start = new Date("2026-12-08T00:00:00+07:00");
  const end = new Date("2026-12-08T23:59:59+07:00");

  const summary = summarizeKaryawanPayroll(
    [
      { id: "emp-beo", name: "Beo", phone: "6289503936755" },
      { id: "emp-zef", name: "Zefanya", phone: "6282393215711" },
    ],
    [
      {
        id: "ord-1",
        invoiceNo: "HLX-20261208-001",
        customerName: "Bima",
        status: "siap_diambil",
        assignedAdminId: "emp-beo",
        assignedAt: new Date("2026-12-08T09:00:00+07:00"),
        finishedAt: new Date("2026-12-08T14:00:00+07:00"),
        createdAt: new Date("2026-12-08T08:00:00+07:00"),
        payoutId: null,
        totalQty: 2,
        itemsSummary: "2x Deep Cleaning",
      },
      {
        id: "ord-2",
        invoiceNo: "HLX-20261207-001",
        customerName: "Raka",
        status: "diambil",
        assignedAdminId: "emp-beo",
        assignedAt: new Date("2026-12-07T09:00:00+07:00"),
        finishedAt: new Date("2026-12-07T16:00:00+07:00"),
        createdAt: new Date("2026-12-07T08:00:00+07:00"),
        payoutId: "payout-1",
        totalQty: 1,
        itemsSummary: "1x Half Face",
      },
      {
        id: "ord-3",
        invoiceNo: "HLX-20261208-002",
        customerName: "Sinta",
        status: "dicuci",
        assignedAdminId: "emp-zef",
        assignedAt: new Date("2026-12-08T10:00:00+07:00"),
        finishedAt: null,
        createdAt: new Date("2026-12-08T09:30:00+07:00"),
        payoutId: null,
        totalQty: 3,
        itemsSummary: "3x Deep Cleaning",
      },
    ],
    { start, end }
  );

  const beo = summary.employees[0];
  const zef = summary.employees[1];

  assert.equal(beo.periodCompletedItems, 2);
  assert.equal(beo.periodSalary, 30000);
  assert.equal(beo.unpaidCompletedItems, 2);
  assert.equal(beo.unpaidSalary, 30000);
  assert.equal(beo.paidCompletedItems, 1);
  assert.equal(beo.paidSalary, 15000);
  assert.equal(beo.allTimeCompletedItems, 3);
  assert.equal(beo.allTimeSalary, 45000);

  assert.equal(zef.periodCompletedItems, 0);
  assert.equal(zef.inProgressItems, 3);
  assert.equal(zef.estimatedInProgressSalary, 45000);

  assert.equal(summary.totalPeriodItems, 2);
  assert.equal(summary.totalPeriodSalary, 30000);
  assert.equal(summary.totalUnpaidItems, 2);
  assert.equal(summary.totalUnpaidSalary, 30000);
  assert.equal(summary.totalPaidItems, 1);
  assert.equal(summary.totalPaidSalary, 15000);
  assert.equal(summary.totalInProgressItems, 3);
  assert.equal(summary.totalAllTimeSalary, 45000);
});
