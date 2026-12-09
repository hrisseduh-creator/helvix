import {
  HELVIX_BRAND,
  ORDER_STATUS_META,
  type OrderStatus,
  type PaymentStatus,
} from "./constants";
import { formatTanggalWIB } from "./date";
import { formatRupiah } from "./format";
import { normalizePhone } from "./phone";

export interface WhatsAppOrderItem {
  serviceName: string;
  qty: number;
  subtotal: number;
  itemNote?: string | null;
}

export interface WhatsAppOrderData {
  invoiceNo: string;
  trackToken: string;
  customerName: string;
  customerPhone: string;
  notes?: string | null;
  estDoneAt?: Date | string | null;
  rackCode?: string | null;
  total: number;
  paidAmount: number;
  paymentStatus: PaymentStatus | string;
  status: OrderStatus | string;
  createdAt: Date | string;
  items: WhatsAppOrderItem[];
}

export function buildTrackingUrl(baseUrl: string, trackToken: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/track/${encodeURIComponent(trackToken)}`;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const phone = normalizePhone(rawPhone);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function formatPaymentStatusForNota(
  paymentStatus: string,
  total: number,
  paidAmount: number
): string {
  if (paymentStatus === "lunas") {
    return "Lunas";
  }
  if (paymentStatus === "dp") {
    const remaining = Math.max(0, total - paidAmount);
    return `DP ${formatRupiah(paidAmount)} - Sisa ${formatRupiah(remaining)}`;
  }
  return "Bayar Saat Ambil";
}

function resolveNotesText(order: WhatsAppOrderData): string | null {
  if (order.notes?.trim()) {
    return order.notes.trim();
  }
  const itemNotes = order.items
    .map((item) => item.itemNote?.trim())
    .filter((note): note is string => Boolean(note));
  if (itemNotes.length > 0) {
    return itemNotes.join("; ");
  }
  return null;
}

/**
 * Bangun pesan Nota WhatsApp persis sesuai template pada PRD.md.
 */
export function buildOrderReceiptMessage(
  order: WhatsAppOrderData,
  trackingUrl: string
): string {
  const tanggal = formatTanggalWIB(order.createdAt, { includeTime: true });
  const itemLines = order.items.map(
    (item) =>
      `- ${item.qty}x ${item.serviceName} = ${formatRupiah(item.subtotal)}`
  );

  const notesText = resolveNotesText(order);
  if (notesText) {
    itemLines.push(`*(Catatan: ${notesText})*`);
  }

  const statusBayar = formatPaymentStatusForNota(
    order.paymentStatus,
    order.total,
    order.paidAmount
  );

  const estimasiSelesai = order.estDoneAt
    ? formatTanggalWIB(order.estDoneAt, { includeDay: true, includeTime: true })
    : "Akan diinformasikan";

  return [
    `Halo *${order.customerName}* 👋`,
    `Terima kasih sudah mempercayakan perawatan barangmu di *${HELVIX_BRAND.displayName}*!`,
    "",
    `*Nota #${order.invoiceNo}* • ${tanggal}`,
    "*Rincian:*",
    ...itemLines,
    "",
    `*Total:* ${formatRupiah(order.total)} (${statusBayar})`,
    `*Estimasi Selesai:* ${estimasiSelesai}`,
    "",
    "Cek status cucianmu secara real-time di sini:",
    trackingUrl,
    "",
    HELVIX_BRAND.address,
    HELVIX_BRAND.tagline,
  ].join("\n");
}

/**
 * Bangun pesan pengingat pengambilan untuk order Siap Diambil > 3 hari.
 */
export function buildPickupReminderMessage(
  order: Pick<
    WhatsAppOrderData,
    | "customerName"
    | "invoiceNo"
    | "rackCode"
    | "total"
    | "paidAmount"
    | "paymentStatus"
  >,
  daysReady: number,
  trackingUrl: string
): string {
  const remaining = Math.max(0, order.total - order.paidAmount);
  const lines = [
    `Halo *${order.customerName}* 👋`,
    `Barangmu untuk *Nota #${order.invoiceNo}* sudah *Siap Diambil / Siap Diantar* di *${HELVIX_BRAND.displayName}* sejak ${daysReady} hari lalu.`,
  ];

  if (order.rackCode) {
    lines.push(`Lokasi rak: *${order.rackCode}*`);
  }

  if (remaining > 0) {
    lines.push(
      `Sisa pembayaran: *${formatRupiah(remaining)}* (${
        order.paymentStatus === "dp" ? "Pelunasan DP" : "Bayar Saat Ambil"
      }).`
    );
  } else {
    lines.push("Status pembayaran: *Lunas*.");
  }

  lines.push(
    "",
    "Detail order dapat dicek di sini:",
    trackingUrl,
    "",
    `Silakan diambil ke ${HELVIX_BRAND.address}. Terima kasih!`,
    HELVIX_BRAND.tagline
  );

  return lines.join("\n");
}

/**
 * Bangun pesan penagihan untuk order Belum Lunas / DP pada menu Rekap.
 */
export function buildPaymentBillMessage(
  order: Pick<
    WhatsAppOrderData,
    | "customerName"
    | "invoiceNo"
    | "total"
    | "paidAmount"
    | "paymentStatus"
    | "status"
  >,
  trackingUrl: string
): string {
  const remaining = Math.max(0, order.total - order.paidAmount);
  const statusLabel =
    ORDER_STATUS_META[order.status as OrderStatus]?.label ?? order.status;

  const lines = [
    `Halo *${order.customerName}* 👋`,
    `Berikut informasi tagihan untuk *Nota #${order.invoiceNo}* (Status: *${statusLabel}*):`,
    `- Total: ${formatRupiah(order.total)}`,
  ];

  if (order.paidAmount > 0) {
    lines.push(`- Sudah dibayar (DP): ${formatRupiah(order.paidAmount)}`);
  }

  lines.push(
    `- *Sisa Tagihan:* *${formatRupiah(remaining)}*`,
    "",
    "Cek detail & status cucianmu di sini:",
    trackingUrl,
    "",
    "Pembayaran dapat dilakukan via Tunai, QRIS, atau Transfer saat pengambilan atau konfirmasi ke admin.",
    HELVIX_BRAND.address,
    HELVIX_BRAND.tagline
  );

  return lines.join("\n");
}

/**
 * Bangun pesan untuk tombol "Chat Admin Helvix" dari halaman tracking publik.
 */
export function buildCustomerChatAdminMessage(invoiceNo?: string): string {
  if (invoiceNo) {
    return `Halo Admin ${HELVIX_BRAND.displayName} 👋 Saya ingin menanyakan status cucian untuk *Nota #${invoiceNo}*. Terima kasih!`;
  }
  return `Halo Admin ${HELVIX_BRAND.displayName} 👋 Saya ingin menanyakan status cucian saya. Terima kasih!`;
}
