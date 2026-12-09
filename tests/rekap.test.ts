import test from "node:test";
import assert from "node:assert/strict";
import { summarizePaymentsByMethod } from "../src/lib/rekap";

test("summarizePaymentsByMethod memisahkan total uang masuk per metode Tunai, QRIS, Transfer", () => {
  const result = summarizePaymentsByMethod([
    { amount: 60000, method: "tunai" },
    { amount: 25000, method: "qris" },
    { amount: 65000, method: "transfer" },
    { amount: 30000, method: "tunai" },
  ]);

  assert.deepEqual(result, {
    tunai: 90000,
    qris: 25000,
    transfer: 65000,
    totalIncome: 180000,
  });
});

test("summarizePaymentsByMethod mengembalikan nol jika belum ada pembayaran", () => {
  assert.deepEqual(summarizePaymentsByMethod([]), {
    tunai: 0,
    qris: 0,
    transfer: 0,
    totalIncome: 0,
  });
});
