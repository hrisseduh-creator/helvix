export const WELCOME_BONUS_POINTS = 500;
export const POINTS_PER_1000_RUPIAH = 10;
export const POINT_RUPIAH_VALUE = 5; // 1 poin = Rp 5 (500 poin = Rp 2.500)
export const MIN_REDEEM_POINTS = 1;
export const STAMP_THRESHOLD = 5;
export const FREE_WASH_MAX_DISCOUNT = 30000;

export interface MemberStampStatus {
  totalCompletedItems: number;
  totalCompletedOrders: number;
  freeStampsUsedTotal: number;
  earnedVouchersTotal: number;
  redeemedVouchersCount: number;
  availableFreeVouchers: number;
  remainingStamps: number;
  stampProgress: number;
  nextCycleProgress: number;
  itemsUntilNextVoucher: number;
}

export type MemberTierName = "Member Silver" | "Member Gold" | "Member Platinum";

export function getMemberTier(totalOrCurrentPoints: number): {
  name: MemberTierName;
  nextTierLabel: string | null;
  pointsToNext: number;
} {
  if (totalOrCurrentPoints >= 3000) {
    return {
      name: "Member Platinum",
      nextTierLabel: null,
      pointsToNext: 0,
    };
  }
  if (totalOrCurrentPoints >= 1500) {
    return {
      name: "Member Gold",
      nextTierLabel: "Member Platinum",
      pointsToNext: 3000 - totalOrCurrentPoints,
    };
  }
  return {
    name: "Member Silver",
    nextTierLabel: "Member Gold",
    pointsToNext: 1500 - Math.max(0, totalOrCurrentPoints),
  };
}

/**
 * Calculate integer points earned for a paid order amount (10 poin per Rp 1.000).
 */
export function calculateEarnedPoints(finalOrderTotal: number): number {
  const safeTotal = Math.max(0, Math.round(finalOrderTotal));
  return Math.floor(safeTotal / 1000) * POINTS_PER_1000_RUPIAH;
}

/**
 * Calculate integer rupiah discount and redeemed points.
 * Members may spend any amount up to their entire point balance (capped only at order subtotal).
 */
export function calculatePointRedemption(
  subtotal: number,
  availablePoints: number,
  requestedPoints: number
): {
  redeemedPoints: number;
  discountAmount: number;
  finalTotal: number;
} {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  const safeAvailable = Math.max(0, Math.trunc(availablePoints));
  const safeRequested = Math.max(0, Math.trunc(requestedPoints));

  if (safeSubtotal <= 0 || safeAvailable <= 0 || safeRequested <= 0) {
    return {
      redeemedPoints: 0,
      discountAmount: 0,
      finalTotal: safeSubtotal,
    };
  }

  const maxPointsBySubtotal = Math.floor(safeSubtotal / POINT_RUPIAH_VALUE);
  const redeemedPoints = Math.min(
    safeRequested,
    safeAvailable,
    maxPointsBySubtotal
  );
  const discountAmount = redeemedPoints * POINT_RUPIAH_VALUE;

  return {
    redeemedPoints,
    discountAmount,
    finalTotal: Math.max(0, safeSubtotal - discountAmount),
  };
}

/**
 * Calculate member 5+1 stamp progress & claimable free-wash vouchers.
 * Each 5 completed items ("diambil") unlocks 1 free wash voucher (up to Rp 30.000).
 */
export function calculateMemberStampStatus(
  completedItemsCount: number,
  freeStampsUsedTotal: number,
  completedOrdersCount = 0
): MemberStampStatus {
  const safeCompleted = Math.max(0, Math.trunc(completedItemsCount));
  const safeCompletedOrders = Math.max(0, Math.trunc(completedOrdersCount));
  const safeUsedStamps = Math.max(0, Math.trunc(freeStampsUsedTotal));

  const earnedVouchersTotal = Math.floor(safeCompleted / STAMP_THRESHOLD);
  const redeemedVouchersCount = Math.floor(safeUsedStamps / STAMP_THRESHOLD);
  const availableFreeVouchers = Math.max(
    0,
    earnedVouchersTotal - redeemedVouchersCount
  );
  const remainingStamps = Math.max(
    0,
    safeCompleted - redeemedVouchersCount * STAMP_THRESHOLD
  );
  const nextCycleProgress = remainingStamps % STAMP_THRESHOLD;
  const stampProgress =
    remainingStamps >= STAMP_THRESHOLD ? STAMP_THRESHOLD : nextCycleProgress;
  const itemsUntilNextVoucher = STAMP_THRESHOLD - nextCycleProgress;

  return {
    totalCompletedItems: safeCompleted,
    totalCompletedOrders: safeCompletedOrders,
    freeStampsUsedTotal: safeUsedStamps,
    earnedVouchersTotal,
    redeemedVouchersCount,
    availableFreeVouchers,
    remainingStamps,
    stampProgress,
    nextCycleProgress,
    itemsUntilNextVoucher,
  };
}

/**
 * Calculate integer member pickup order total after optional 5+1 free-wash voucher
 * and optional point redemption.
 */
export function calculateMemberOrderPricing(input: {
  subtotal: number;
  availableFreeVouchers: number;
  useFreeVoucher: boolean;
  availablePoints: number;
  requestedPoints: number;
}): {
  freeVoucherDiscount: number;
  freeStampsUsed: number;
  redeemedPoints: number;
  pointDiscountAmount: number;
  totalDiscount: number;
  finalTotal: number;
} {
  const safeSubtotal = Math.max(0, Math.round(input.subtotal));
  const canApplyVoucher =
    input.useFreeVoucher && input.availableFreeVouchers > 0 && safeSubtotal > 0;

  const freeVoucherDiscount = canApplyVoucher
    ? Math.min(safeSubtotal, FREE_WASH_MAX_DISCOUNT)
    : 0;
  const freeStampsUsed = freeVoucherDiscount > 0 ? STAMP_THRESHOLD : 0;

  const subtotalAfterVoucher = Math.max(0, safeSubtotal - freeVoucherDiscount);
  const pointRedeem = calculatePointRedemption(
    subtotalAfterVoucher,
    input.availablePoints,
    input.requestedPoints
  );

  return {
    freeVoucherDiscount,
    freeStampsUsed,
    redeemedPoints: pointRedeem.redeemedPoints,
    pointDiscountAmount: pointRedeem.discountAmount,
    totalDiscount: freeVoucherDiscount + pointRedeem.discountAmount,
    finalTotal: pointRedeem.finalTotal,
  };
}
