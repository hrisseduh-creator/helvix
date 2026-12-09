import type { PaymentStatus } from "./constants";

export interface CartItemInput {
  serviceId: string;
  serviceName: string;
  unitPrice: number;
  qty: number;
  itemNote?: string;
}

export interface CalculatedLineItem {
  serviceId: string;
  serviceName: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
  itemNote: string | null;
}

export interface OrderTotals {
  items: CalculatedLineItem[];
  totalQty: number;
  total: number;
}

/**
 * Calculate line item subtotals and total in integer rupiah.
 */
export function calculateOrderTotals(inputs: CartItemInput[]): OrderTotals {
  const items: CalculatedLineItem[] = [];
  let totalQty = 0;
  let total = 0;

  for (const item of inputs) {
    const qty = Math.trunc(item.qty);
    if (qty <= 0) {
      continue;
    }
    const unitPrice = Math.round(item.unitPrice);
    if (unitPrice < 0) {
      throw new Error("Harga layanan tidak boleh negatif");
    }
    const subtotal = unitPrice * qty;
    totalQty += qty;
    total += subtotal;
    items.push({
      serviceId: item.serviceId,
      serviceName: item.serviceName,
      unitPrice,
      qty,
      subtotal,
      itemNote: item.itemNote?.trim() ? item.itemNote.trim() : null,
    });
  }

  return {
    items,
    totalQty,
    total,
  };
}

export interface PaymentSummaryResult {
  paidAmount: number;
  remainingAmount: number;
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Validate and compute paid & remaining amounts in integer rupiah.
 */
export function calculatePaymentSummary(
  total: number,
  paymentStatus: PaymentStatus,
  dpAmountInput: number
): PaymentSummaryResult {
  const safeTotal = Math.max(0, Math.round(total));
  if (safeTotal <= 0) {
    return {
      paidAmount: 0,
      remainingAmount: 0,
      isValid: false,
      errorMessage: "Pilih minimal 1 layanan terlebih dahulu.",
    };
  }

  if (paymentStatus === "lunas") {
    return {
      paidAmount: safeTotal,
      remainingAmount: 0,
      isValid: true,
      errorMessage: null,
    };
  }

  if (paymentStatus === "bayar_saat_ambil") {
    return {
      paidAmount: 0,
      remainingAmount: safeTotal,
      isValid: true,
      errorMessage: null,
    };
  }

  // paymentStatus === "dp"
  const safeDp = Number.isFinite(dpAmountInput) ? Math.round(dpAmountInput) : 0;
  if (safeDp <= 0) {
    return {
      paidAmount: 0,
      remainingAmount: safeTotal,
      isValid: false,
      errorMessage: "Nominal DP harus lebih dari Rp 0.",
    };
  }
  if (safeDp >= safeTotal) {
    return {
      paidAmount: safeDp,
      remainingAmount: 0,
      isValid: false,
      errorMessage:
        "Nominal DP sama atau melebihi total tagihan. Pilih status Lunas.",
    };
  }

  return {
    paidAmount: safeDp,
    remainingAmount: safeTotal - safeDp,
    isValid: true,
    errorMessage: null,
  };
}
