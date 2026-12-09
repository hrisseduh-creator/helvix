import type { PaymentMethod } from "./constants";

export interface PaymentEntryLite {
  amount: number;
  method: string;
}

export interface MethodTotals {
  tunai: number;
  qris: number;
  transfer: number;
  totalIncome: number;
}

/**
 * Aggregate integer rupiah income split by payment method (Tunai, QRIS, Transfer).
 */
export function summarizePaymentsByMethod(
  payments: PaymentEntryLite[]
): MethodTotals {
  const totals: MethodTotals = {
    tunai: 0,
    qris: 0,
    transfer: 0,
    totalIncome: 0,
  };

  for (const payment of payments) {
    const amount = Math.max(0, Math.round(payment.amount));
    const method = payment.method as PaymentMethod;
    if (method === "tunai") {
      totals.tunai += amount;
    } else if (method === "qris") {
      totals.qris += amount;
    } else if (method === "transfer") {
      totals.transfer += amount;
    }
    totals.totalIncome += amount;
  }

  return totals;
}
