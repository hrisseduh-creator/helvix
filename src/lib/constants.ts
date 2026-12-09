export const HELVIX_BRAND = {
  name: "HELVIX",
  displayName: "Helvix",
  tagline: "#TrustInHelvix",
  address: "Jl. Gambirsawit Utara No. 2B, Kota Madiun",
  adminWaDisplay: "0877-2253-5322",
  adminWaNumber: "6287722535322",
  timezone: "Asia/Jakarta",
} as const;

export const ORDER_STATUSES = [
  "diterima",
  "dicuci",
  "finishing",
  "siap_diambil",
  "diambil",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "lunas",
  "dp",
  "bayar_saat_ambil",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Opsi pembayaran aktif saat input order baru: Bayar Awal (lunas) atau Bayar Akhir (bayar_saat_ambil).
 */
export const CREATE_ORDER_PAYMENT_STATUSES = [
  "lunas",
  "bayar_saat_ambil",
] as const;

export type CreateOrderPaymentStatus =
  (typeof CREATE_ORDER_PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["tunai", "qris", "transfer"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    trackingLabel: string;
    trackingDescription: string;
    nextStatus: OrderStatus | null;
    nextButtonLabel: string | null;
    badgeClass: string;
  }
> = {
  diterima: {
    label: "Diterima",
    trackingLabel: "Diterima",
    trackingDescription: "Order telah diterima oleh kasir Helvix",
    nextStatus: "dicuci",
    nextButtonLabel: "Pindah ke Dicuci",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/40",
  },
  dicuci: {
    label: "Dicuci",
    trackingLabel: "Dicuci",
    trackingDescription: "Barang sedang dalam proses deep cleaning / wash",
    nextStatus: "finishing",
    nextButtonLabel: "Pindah ke Finishing",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/40",
  },
  finishing: {
    label: "Finishing",
    trackingLabel: "Pengeringan / Finishing",
    trackingDescription: "Proses pengeringan, sterilisasi, dan parfum",
    nextStatus: "siap_diambil",
    nextButtonLabel: "Pindah ke Siap Diambil / Siap Diantar",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/40",
  },
  siap_diambil: {
    label: "Siap Diambil / Siap Diantar",
    trackingLabel: "Siap Diambil / Siap Diantar",
    trackingDescription:
      "Barang bersih, rapi, dan sudah siap diambil di rak atau diantar",
    nextStatus: "diambil",
    nextButtonLabel: "Tandai Sudah Diambil / Diantar",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  },
  diambil: {
    label: "Selesai",
    trackingLabel: "Sudah Diambil / Diantar",
    trackingDescription: "Barang telah diterima pelanggan, transaksi selesai",
    nextStatus: null,
    nextButtonLabel: null,
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  {
    label: string;
    badgeClass: string;
  }
> = {
  lunas: {
    label: "Bayar Awal (Lunas)",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  },
  dp: {
    label: "DP",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  },
  bayar_saat_ambil: {
    label: "Bayar Akhir",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/40",
  },
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  {
    label: string;
  }
> = {
  tunai: { label: "Tunai" },
  qris: { label: "QRIS" },
  transfer: { label: "Transfer" },
};

export const STALE_READY_DAYS = 3;

export const PICKUP_AREAS = [
  "Kec. Kartoharjo",
  "Kec. Manguharjo",
  "Kec. Taman",
  "Sekitar Jl. Gambirsawit Utara",
  "Area Kota Madiun Lainnya",
] as const;

export const PICKUP_SLOTS = [
  "Pagi (09:00 - 12:00 WIB)",
  "Siang (13:00 - 16:00 WIB)",
  "Sore (16:00 - 19:00 WIB)",
] as const;
