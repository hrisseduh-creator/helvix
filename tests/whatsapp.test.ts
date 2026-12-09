import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCustomerChatAdminMessage,
  buildOrderReceiptMessage,
  buildPaymentBillMessage,
  buildPickupReminderMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "../src/lib/whatsapp";

test("buildTrackingUrl menggabungkan baseUrl dan token tanpa double slash", () => {
  assert.equal(
    buildTrackingUrl("https://helvix.id/", "abc_123-XYZ98765"),
    "https://helvix.id/track/abc_123-XYZ98765"
  );
});

test("buildOrderReceiptMessage sesuai template PRD.md dan di-encodeURIComponent", () => {
  const trackingUrl = "https://helvix.id/track/tok999";
  const message = buildOrderReceiptMessage(
    {
      invoiceNo: "HLX-20261205-001",
      trackToken: "tok999",
      customerName: "Raka Aditya",
      customerPhone: "0877-2253-5322",
      notes: "Nike Air Force 1 putih, tali kotor",
      estDoneAt: new Date("2026-12-07T10:00:00.000Z"), // 17:00 WIB Senin
      rackCode: "A-01",
      total: 100000,
      paidAmount: 40000,
      paymentStatus: "dp",
      status: "diterima",
      createdAt: new Date("2026-12-05T09:23:00.000Z"), // 16:23 WIB
      items: [
        {
          serviceName: "Deep Cleaning",
          qty: 2,
          subtotal: 60000,
        },
        {
          serviceName: "Full Face (Reguler Wash)",
          qty: 1,
          subtotal: 40000,
        },
      ],
    },
    trackingUrl
  );

  const expected = [
    "Halo *Raka Aditya* 👋",
    "Terima kasih sudah mempercayakan perawatan barangmu di *Helvix*!",
    "",
    "*Nota #HLX-20261205-001* • 5 Des 2026, 16:23 WIB",
    "*Rincian:*",
    "- 2x Deep Cleaning = Rp 60.000",
    "- 1x Full Face (Reguler Wash) = Rp 40.000",
    "*(Catatan: Nike Air Force 1 putih, tali kotor)*",
    "",
    "*Total:* Rp 100.000 (DP Rp 40.000 - Sisa Rp 60.000)",
    "*Estimasi Selesai:* Senin, 7 Des 2026, 17:00 WIB",
    "",
    "Cek status cucianmu secara real-time di sini:",
    "https://helvix.id/track/tok999",
    "",
    "Jl. Gambirsawit Utara No. 2B, Kota Madiun",
    "#TrustInHelvix",
  ].join("\n");

  assert.equal(message, expected);

  const waUrl = buildWhatsAppUrl("0877-2253-5322", message);
  assert.ok(waUrl.startsWith("https://wa.me/6287722535322?text="));
  const encodedQuery = waUrl.split("?text=")[1];
  assert.equal(decodeURIComponent(encodedQuery), expected);
});

test("buildOrderReceiptMessage menghilangkan baris Catatan jika notes kosong", () => {
  const message = buildOrderReceiptMessage(
    {
      invoiceNo: "HLX-20261205-002",
      trackToken: "tok111",
      customerName: "Sinta",
      customerPhone: "6285612349876",
      notes: null,
      estDoneAt: null,
      total: 30000,
      paidAmount: 30000,
      paymentStatus: "lunas",
      status: "diterima",
      createdAt: new Date("2026-12-05T09:00:00.000Z"),
      items: [
        {
          serviceName: "Deep Cleaning",
          qty: 1,
          subtotal: 30000,
        },
      ],
    },
    "https://helvix.id/track/tok111"
  );

  assert.equal(message.includes("*(Catatan:"), false);
  assert.ok(message.includes("*Total:* Rp 30.000 (Lunas)"));
  assert.ok(message.includes("*Estimasi Selesai:* Akan diinformasikan"));
});

test("buildPickupReminderMessage, buildPaymentBillMessage, dan buildCustomerChatAdminMessage berisi info penting", () => {
  const reminder = buildPickupReminderMessage(
    {
      customerName: "Bima",
      invoiceNo: "HLX-20261201-001",
      rackCode: "A-02",
      total: 60000,
      paidAmount: 0,
      paymentStatus: "bayar_saat_ambil",
    },
    4,
    "https://helvix.id/track/abc"
  );
  assert.ok(reminder.includes("Siap Diambil"));
  assert.ok(reminder.includes("4 hari"));
  assert.ok(reminder.includes("A-02"));
  assert.ok(reminder.includes("Rp 60.000"));

  const bill = buildPaymentBillMessage(
    {
      customerName: "Sinta",
      invoiceNo: "HLX-20261205-001",
      total: 65000,
      paidAmount: 25000,
      paymentStatus: "dp",
      status: "dicuci",
    },
    "https://helvix.id/track/def"
  );
  assert.ok(bill.includes("Rp 25.000"));
  assert.ok(bill.includes("Rp 40.000"));
  assert.ok(bill.includes("HLX-20261205-001"));

  const adminChat = buildCustomerChatAdminMessage("HLX-20261205-001");
  assert.ok(adminChat.includes("HLX-20261205-001"));
});
