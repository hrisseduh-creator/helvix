import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const FIXED_SERVICES = [
  {
    id: "svc-shoes-deep-cleaning",
    category: "Shoes",
    name: "Deep Cleaning",
    price: 30000,
    unit: "pasang",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "svc-hat-deep-cleaning",
    category: "Hat & Bag",
    name: "Hat (Deep Cleaning)",
    price: 20000,
    unit: "pcs",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "svc-white-hat-deep-cleaning",
    category: "Hat & Bag",
    name: "White Hat (Deep Cleaning)",
    price: 25000,
    unit: "pcs",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "svc-hand-bag-deep-cleaning",
    category: "Hat & Bag",
    name: "Hand Bag (Deep Cleaning)",
    price: 30000,
    unit: "pcs",
    sortOrder: 4,
    isActive: true,
  },
  {
    id: "svc-backpacker-deep-cleaning",
    category: "Hat & Bag",
    name: "Backpacker (Deep Cleaning)",
    price: 35000,
    unit: "pcs",
    sortOrder: 5,
    isActive: true,
  },
  {
    id: "svc-helmet-half-face",
    category: "Helmet",
    name: "Half Face (Reguler Wash)",
    price: 30000,
    unit: "pcs",
    sortOrder: 6,
    isActive: true,
  },
  {
    id: "svc-helmet-full-face",
    category: "Helmet",
    name: "Full Face (Reguler Wash)",
    price: 40000,
    unit: "pcs",
    sortOrder: 7,
    isActive: true,
  },
] as const;

function randomTrackToken(): string {
  return crypto.randomBytes(12).toString("base64url");
}

function hashSeedPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function compactWibDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return `${map.year}${map.month}${map.day}`;
}

async function main() {
  for (const service of FIXED_SERVICES) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {
        category: service.category,
        name: service.name,
        price: service.price,
        unit: service.unit,
        sortOrder: service.sortOrder,
        isActive: service.isActive,
      },
      create: service,
    });
  }

  // Pastikan admin utama & 2 karyawan memiliki akun & role masing-masing
  await prisma.admin.upsert({
    where: { phone: "6287722535322" },
    update: { role: "admin", isActive: true },
    create: {
      name: "Admin Utama Helvix",
      phone: "6287722535322",
      role: "admin",
      passwordHash: hashSeedPassword("helvix123"),
      isActive: true,
    },
  });

  const EMPLOYEES = [
    { name: "Beo", phone: "6289503936755" },
    { name: "Zefanya", phone: "6282393215711" },
  ] as const;

  for (const emp of EMPLOYEES) {
    await prisma.admin.upsert({
      where: { phone: emp.phone },
      update: { name: emp.name, role: "karyawan", isActive: true },
      create: {
        name: emp.name,
        phone: emp.phone,
        role: "karyawan",
        passwordHash: hashSeedPassword("karyawan123"),
        isActive: true,
      },
    });
  }

  const adminsWithoutPass = await prisma.admin.findMany({
    where: { passwordHash: null },
    select: { id: true },
  });
  for (const adm of adminsWithoutPass) {
    await prisma.admin.update({
      where: { id: adm.id },
      data: { passwordHash: hashSeedPassword("helvix123") },
    });
  }

  // Seed contoh member jika belum ada
  const existingMemberCount = await prisma.member.count();
  if (existingMemberCount === 0) {
    const sampleMember = await prisma.member.create({
      data: {
        name: "Bima Pratama",
        phone: "6281234567890",
        passwordHash: hashSeedPassword("member123"),
        points: 850,
        defaultAddress: "Jl. Pahlawan No. 15, Kec. Kartoharjo, Kota Madiun",
        pointLogs: {
          create: [
            {
              points: 500,
              type: "bonus",
              description: "Bonus selamat datang Member Helvix",
            },
            {
              points: 350,
              type: "earn",
              description: "Poin transaksi cuci satuan sebelumnya",
            },
          ],
        },
      },
    });

    await prisma.order.updateMany({
      where: { customerPhone: "6281234567890", memberId: null },
      data: { memberId: sampleMember.id },
    });
  }

  const existingOrderCount = await prisma.order.count();
  if (existingOrderCount > 0) {
    console.log(
      `Seed dilewati: sudah terdapat ${existingOrderCount} order di database.`
    );
    return;
  }

  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);
  const hoursFromNow = (h: number) =>
    new Date(now.getTime() + h * 60 * 60 * 1000);

  const fiveDaysAgo = hoursAgo(120);
  const fourDaysTwoHoursAgo = hoursAgo(98);
  const todayCompact = compactWibDate(now);
  const fiveDaysAgoCompact = compactWibDate(fiveDaysAgo);

  // 1. Order Siap Diambil > 3 hari (mengendap 4+ hari) & Bayar Saat Ambil
  await prisma.order.create({
    data: {
      invoiceNo: `HLX-${fiveDaysAgoCompact}-001`,
      trackToken: randomTrackToken(),
      customerName: "Bima Pratama",
      customerPhone: "6281234567890",
      notes: "Converse 70s hitam & helm INK hitam doff",
      estDoneAt: hoursAgo(96),
      rackCode: "A-02",
      total: 60000,
      paidAmount: 0,
      paymentStatus: "bayar_saat_ambil",
      status: "siap_diambil",
      createdAt: fiveDaysAgo,
      items: {
        create: [
          {
            serviceId: "svc-shoes-deep-cleaning",
            serviceName: "Deep Cleaning",
            unitPrice: 30000,
            qty: 1,
            subtotal: 30000,
            itemNote: "Converse 70s hitam",
          },
          {
            serviceId: "svc-helmet-half-face",
            serviceName: "Half Face (Reguler Wash)",
            unitPrice: 30000,
            qty: 1,
            subtotal: 30000,
            itemNote: "Helm INK hitam doff",
          },
        ],
      },
      statusLogs: {
        create: [
          { status: "diterima", changedAt: fiveDaysAgo },
          { status: "dicuci", changedAt: hoursAgo(114) },
          { status: "finishing", changedAt: hoursAgo(106) },
          { status: "siap_diambil", changedAt: fourDaysTwoHoursAgo },
        ],
      },
    },
  });

  // 2. Order Bayar Akhir (sedang Dicuci, masuk kemarin -> prioritas 2-3 hari)
  await prisma.order.create({
    data: {
      invoiceNo: `HLX-${todayCompact}-001`,
      trackToken: randomTrackToken(),
      customerName: "Sinta Maharani",
      customerPhone: "6285612349876",
      notes: "Tas kanvas krem & tas kerja coklat",
      estDoneAt: hoursFromNow(18),
      rackCode: "B-01",
      total: 65000,
      paidAmount: 0,
      paymentStatus: "bayar_saat_ambil",
      status: "dicuci",
      createdAt: hoursAgo(30),
      items: {
        create: [
          {
            serviceId: "svc-backpacker-deep-cleaning",
            serviceName: "Backpacker (Deep Cleaning)",
            unitPrice: 35000,
            qty: 1,
            subtotal: 35000,
            itemNote: "Tas kanvas krem",
          },
          {
            serviceId: "svc-hand-bag-deep-cleaning",
            serviceName: "Hand Bag (Deep Cleaning)",
            unitPrice: 30000,
            qty: 1,
            subtotal: 30000,
            itemNote: "Tas kerja coklat",
          },
        ],
      },
      statusLogs: {
        create: [
          { status: "diterima", changedAt: hoursAgo(30) },
          { status: "dicuci", changedAt: hoursAgo(18) },
        ],
      },
    },
  });

  // 3. Order Diterima (baru masuk hari ini) - Lunas Tunai
  await prisma.order.create({
    data: {
      invoiceNo: `HLX-${todayCompact}-002`,
      trackToken: randomTrackToken(),
      customerName: "Raka Aditya",
      customerPhone: "6287711223344",
      notes: "Nike Air Force 1 putih (tali kotor) & NB 550 abu",
      estDoneAt: hoursFromNow(48),
      rackCode: "A-01",
      total: 60000,
      paidAmount: 60000,
      paymentStatus: "lunas",
      status: "diterima",
      createdAt: hoursAgo(1),
      items: {
        create: [
          {
            serviceId: "svc-shoes-deep-cleaning",
            serviceName: "Deep Cleaning",
            unitPrice: 30000,
            qty: 2,
            subtotal: 60000,
            itemNote: "Nike AF1 putih + NB 550 abu",
          },
        ],
      },
      statusLogs: {
        create: [{ status: "diterima", changedAt: hoursAgo(1) }],
      },
      payments: {
        create: [{ amount: 60000, method: "tunai", paidAt: hoursAgo(1) }],
      },
    },
  });

  // 4. Order Selesai (Sudah Diambil) hari ini - Lunas Transfer
  await prisma.order.create({
    data: {
      invoiceNo: `HLX-${todayCompact}-003`,
      trackToken: randomTrackToken(),
      customerName: "Dewi Lestari",
      customerPhone: "6289655443322",
      notes: "Helm KYT full face & topi putih polos",
      estDoneAt: hoursAgo(2),
      rackCode: "C-03",
      total: 65000,
      paidAmount: 65000,
      paymentStatus: "lunas",
      status: "diambil",
      createdAt: hoursAgo(8),
      items: {
        create: [
          {
            serviceId: "svc-helmet-full-face",
            serviceName: "Full Face (Reguler Wash)",
            unitPrice: 40000,
            qty: 1,
            subtotal: 40000,
            itemNote: "Helm KYT full face",
          },
          {
            serviceId: "svc-white-hat-deep-cleaning",
            serviceName: "White Hat (Deep Cleaning)",
            unitPrice: 25000,
            qty: 1,
            subtotal: 25000,
            itemNote: "Topi putih polos",
          },
        ],
      },
      statusLogs: {
        create: [
          { status: "diterima", changedAt: hoursAgo(8) },
          { status: "dicuci", changedAt: hoursAgo(6) },
          { status: "finishing", changedAt: hoursAgo(4) },
          { status: "siap_diambil", changedAt: hoursAgo(2) },
          { status: "diambil", changedAt: hoursAgo(0.5) },
        ],
      },
      payments: {
        create: [{ amount: 65000, method: "transfer", paidAt: hoursAgo(0.5) }],
      },
    },
  });

  console.log("Seed selesai: 7 layanan dan 4 transaksi contoh berhasil dibuat.");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
