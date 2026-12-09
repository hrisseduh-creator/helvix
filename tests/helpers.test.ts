import test from "node:test";
import assert from "node:assert/strict";
import { formatRupiah, formatRibuan } from "../src/lib/format";
import {
  normalizePhone,
  isValidWhatsAppPhone,
  maskPhone,
} from "../src/lib/phone";
import {
  formatBulanTahunWIB,
  formatTanggalWIB,
  formatJamWIB,
  getWibDateKey,
  getWibMonthKey,
  getWibDayRangeUtc,
  parseWibDateTimeInput,
  toWibDateTimeInputValue,
  isOverdueReady,
} from "../src/lib/date";
import {
  calculateOrderTotals,
  calculatePaymentSummary,
} from "../src/lib/calculations";
import { generateTrackToken, formatInvoiceNo } from "../src/lib/token";

test("formatRupiah memformat integer rupiah dengan titik pemisah ribuan", () => {
  assert.equal(formatRupiah(30000), "Rp 30.000");
  assert.equal(formatRupiah(0), "Rp 0");
  assert.equal(formatRupiah(1250000), "Rp 1.250.000");
  assert.equal(formatRupiah(-5000), "-Rp 5.000");
  assert.equal(formatRibuan(40000), "40.000");
});

test("normalizePhone mengubah nomor lokal menjadi 628...", () => {
  assert.equal(normalizePhone("0877-2253-5322"), "6287722535322");
  assert.equal(normalizePhone("+62 877 2253 5322"), "6287722535322");
  assert.equal(normalizePhone("87722535322"), "6287722535322");
  assert.equal(normalizePhone("62087722535322"), "6287722535322");
  assert.equal(normalizePhone("6281234567890"), "6281234567890");
});

test("isValidWhatsAppPhone memvalidasi panjang dan awalan 628", () => {
  assert.equal(isValidWhatsAppPhone("0877-2253-5322"), true);
  assert.equal(isValidWhatsAppPhone("+62812345678"), true);
  assert.equal(isValidWhatsAppPhone("08123"), false);
  assert.equal(isValidWhatsAppPhone("0215551234"), false);
  assert.equal(maskPhone("087722535322"), "62877••••322");
});

test("helper tanggal WIB memformat zona Asia/Jakarta secara deterministik", () => {
  // 2026-12-05T09:23:00Z == 2026-12-05T16:23:00+07:00 (Sabtu, 5 Des 2026, 16:23 WIB)
  const sample = new Date("2026-12-05T09:23:00.000Z");
  assert.equal(formatTanggalWIB(sample), "5 Des 2026");
  assert.equal(
    formatTanggalWIB(sample, { includeDay: true, includeTime: true }),
    "Sabtu, 5 Des 2026, 16:23 WIB"
  );
  assert.equal(formatJamWIB(sample), "16:23 WIB");
  assert.equal(getWibDateKey(sample), "2026-12-05");
  assert.equal(getWibMonthKey(sample), "2026-12");

  // Pergantian hari WIB: 2026-12-05T18:00:00Z == 2026-12-06T01:00:00+07:00
  const midnightCross = new Date("2026-12-05T18:00:00.000Z");
  assert.equal(getWibDateKey(midnightCross), "2026-12-06");

  const range = getWibDayRangeUtc("2026-12-05");
  assert.equal(range.start.toISOString(), "2026-12-04T17:00:00.000Z");
  assert.equal(range.end.toISOString(), "2026-12-05T16:59:59.999Z");

  const parsedInput = parseWibDateTimeInput("2026-12-05T16:23");
  assert.equal(parsedInput?.toISOString(), "2026-12-05T09:23:00.000Z");
  assert.equal(toWibDateTimeInputValue(sample), "2026-12-05T16:23");
  assert.equal(formatBulanTahunWIB("2026-12"), "Desember 2026");
  assert.equal(formatBulanTahunWIB("2026-01"), "Januari 2026");
});

test("isOverdueReady mendeteksi order siap diambil lebih dari 3 hari", () => {
  const now = new Date("2026-12-05T09:00:00.000Z");
  const exactly3Days = new Date("2026-12-02T09:00:00.000Z");
  const over3Days = new Date("2026-12-02T08:59:00.000Z");
  assert.equal(isOverdueReady(exactly3Days, now), false);
  assert.equal(isOverdueReady(over3Days, now), true);
});

test("calculateOrderTotals menghitung subtotal dan total integer rupiah", () => {
  const result = calculateOrderTotals([
    {
      serviceId: "svc-1",
      serviceName: "Deep Cleaning",
      unitPrice: 30000,
      qty: 2,
      itemNote: "  Nike AF1 putih  ",
    },
    {
      serviceId: "svc-2",
      serviceName: "Hat (Deep Cleaning)",
      unitPrice: 20000,
      qty: 0,
    },
    {
      serviceId: "svc-7",
      serviceName: "Full Face (Reguler Wash)",
      unitPrice: 40000,
      qty: 1,
    },
  ]);

  assert.equal(result.totalQty, 3);
  assert.equal(result.total, 100000);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].subtotal, 60000);
  assert.equal(result.items[0].itemNote, "Nike AF1 putih");
  assert.equal(result.items[1].subtotal, 40000);
});

test("calculatePaymentSummary memvalidasi Lunas, DP, dan Bayar Saat Ambil", () => {
  const lunas = calculatePaymentSummary(100000, "lunas", 0);
  assert.deepEqual(lunas, {
    paidAmount: 100000,
    remainingAmount: 0,
    isValid: true,
    errorMessage: null,
  });

  const dpValid = calculatePaymentSummary(100000, "dp", 40000);
  assert.deepEqual(dpValid, {
    paidAmount: 40000,
    remainingAmount: 60000,
    isValid: true,
    errorMessage: null,
  });

  const dpInvalidZero = calculatePaymentSummary(100000, "dp", 0);
  assert.equal(dpInvalidZero.isValid, false);

  const dpInvalidFull = calculatePaymentSummary(100000, "dp", 100000);
  assert.equal(dpInvalidFull.isValid, false);

  const bayarAmbil = calculatePaymentSummary(100000, "bayar_saat_ambil", 50000);
  assert.deepEqual(bayarAmbil, {
    paidAmount: 0,
    remainingAmount: 100000,
    isValid: true,
    errorMessage: null,
  });
});

test("generateTrackToken dan formatInvoiceNo menghasilkan token acak dan format nota benar", () => {
  const t1 = generateTrackToken();
  const t2 = generateTrackToken();
  assert.equal(t1.length, 16);
  assert.equal(t2.length, 16);
  assert.notEqual(t1, t2);
  assert.match(t1, /^[A-Za-z0-9_-]{16}$/);
  assert.equal(formatInvoiceNo("20261205", 1), "HLX-20261205-001");
  assert.equal(formatInvoiceNo("20261205", 24), "HLX-20261205-024");
});
