import test from "node:test";
import assert from "node:assert/strict";
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/auth";
import {
  calculateEarnedPoints,
  calculateMemberOrderPricing,
  calculateMemberStampStatus,
  calculatePointRedemption,
  getMemberTier,
} from "../src/lib/loyalty";

test("hashPassword dan verifyPassword memvalidasi password secara aman", () => {
  const hash = hashPassword("rahasia123");
  assert.ok(hash.includes(":"));
  assert.equal(verifyPassword("rahasia123", hash), true);
  assert.equal(verifyPassword("salah999", hash), false);
});

test("generateResetCode dan hashResetCode menghasilkan kode 6 digit yang cocok", () => {
  const { code, codeHash } = generateResetCode();
  assert.match(code, /^\d{6}$/);
  assert.equal(hashResetCode(code), codeHash);
  assert.notEqual(hashResetCode("000000"), codeHash);
});

test("signSessionToken dan verifySessionToken memvalidasi payload & masa berlaku", () => {
  const now = 1_700_000_000_000;
  const token = signSessionToken(
    {
      userId: "usr-1",
      role: "member",
      phone: "6281234567890",
      name: "Bima",
    },
    3600,
    now
  );

  const valid = verifySessionToken(token, now + 1000);
  assert.equal(valid?.userId, "usr-1");
  assert.equal(valid?.role, "member");

  const expired = verifySessionToken(token, now + 3601 * 1000);
  assert.equal(expired, null);

  const tampered = verifySessionToken(`${token}x`, now + 1000);
  assert.equal(tampered, null);
});

test("loyalty helpers menghitung poin, penukaran poin, dan tier member dengan integer", () => {
  assert.equal(calculateEarnedPoints(30000), 300);
  assert.equal(calculateEarnedPoints(65000), 650);

  const redeem = calculatePointRedemption(30000, 1200, 1000);
  assert.deepEqual(redeem, {
    redeemedPoints: 1000,
    discountAmount: 5000,
    finalTotal: 25000,
  });

  // Bisa habiskan semua saldo poin (mis. 850 poin = Rp 4.250)
  const spendAll = calculatePointRedemption(30000, 850, 850);
  assert.deepEqual(spendAll, {
    redeemedPoints: 850,
    discountAmount: 4250,
    finalTotal: 25750,
  });

  // Tidak boleh melebihi subtotal (2000 rupiah maks 400 poin -> Rp 0)
  const capped = calculatePointRedemption(2000, 1500, 1000);
  assert.deepEqual(capped, {
    redeemedPoints: 400,
    discountAmount: 2000,
    finalTotal: 0,
  });

  assert.equal(getMemberTier(500).name, "Member Silver");
  assert.equal(getMemberTier(1600).name, "Member Gold");
  assert.equal(getMemberTier(3200).name, "Member Platinum");
});

test("calculateMemberStampStatus dan calculateMemberOrderPricing menghitung stamp 5x gratis 1x dengan tepat", () => {
  const fourItems = calculateMemberStampStatus(4, 0, 3);
  assert.equal(fourItems.availableFreeVouchers, 0);
  assert.equal(fourItems.stampProgress, 4);
  assert.equal(fourItems.itemsUntilNextVoucher, 1);

  // Tepat 5 item selesai -> 1 voucher gratis aktif, stampProgress tetap 5 (bukan reset ke 0 sebelum dipakai)
  const fiveItems = calculateMemberStampStatus(5, 0, 5);
  assert.equal(fiveItems.availableFreeVouchers, 1);
  assert.equal(fiveItems.stampProgress, 5);
  assert.equal(fiveItems.itemsUntilNextVoucher, 5);

  // 7 item selesai, belum diklaim -> 1 voucher gratis aktif + 2/5 menuju voucher ke-2
  const sevenItems = calculateMemberStampStatus(7, 0, 5);
  assert.equal(sevenItems.availableFreeVouchers, 1);
  assert.equal(sevenItems.stampProgress, 5);
  assert.equal(sevenItems.nextCycleProgress, 2);
  assert.equal(sevenItems.itemsUntilNextVoucher, 3);

  // Setelah pakai 1 voucher (5 stamp terpakai) dari 7 item -> sisa 2/5
  const afterClaim = calculateMemberStampStatus(7, 5, 5);
  assert.equal(afterClaim.availableFreeVouchers, 0);
  assert.equal(afterClaim.stampProgress, 2);
  assert.equal(afterClaim.itemsUntilNextVoucher, 3);

  // Pricing memakai voucher pada order Rp 40.000 + 500 poin (Rp 2.500) -> total Rp 7.500
  const pricing = calculateMemberOrderPricing({
    subtotal: 40000,
    availableFreeVouchers: 1,
    useFreeVoucher: true,
    availablePoints: 1000,
    requestedPoints: 500,
  });
  assert.deepEqual(pricing, {
    freeVoucherDiscount: 30000,
    freeStampsUsed: 5,
    redeemedPoints: 500,
    pointDiscountAmount: 2500,
    totalDiscount: 32500,
    finalTotal: 7500,
  });
});
