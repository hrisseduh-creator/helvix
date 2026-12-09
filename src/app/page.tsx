import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardPathForRole } from "@/lib/auth";
import {
  ArrowRight,
  Award,
  BadgePercent,
  CheckCircle2,
  Clock,
  Footprints,
  Gift,
  HardHat,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { WaOrderStatusLookup } from "@/components/landing/WaOrderStatusLookup";
import { HELVIX_BRAND } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { getActiveServices } from "@/lib/queries";
import { getServerSession } from "@/lib/session";
import { buildCustomerChatAdminMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const PROMOS = [
  {
    category: "Paket Bundling / Kuantitas",
    badge: "HEMAT RAME-RAME",
    title: "Cuci 3 Gratis 1 / Cuci 2 Diskon Rp 10.000",
    description:
      "Cocok untuk Anda yang punya beberapa sepatu atau mencuci bareng teman/keluarga. Contoh: 2 pasang Shoes Deep Cleaning (Rp 60.000) + 1 Helmet Full Face (Rp 40.000) = Rp 100.000, diberi potongan Rp 10.000 jadi Rp 90.000.",
    highlight: "Potongan langsung Rp 10.000 atau Cuci 3 Gratis 1",
    ctaLabel: "Pesan Bundling via Member",
    href: "/member",
    external: false,
    accentClass: "border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]",
  },
  {
    category: "Paket Bundling / Kuantitas",
    badge: "COMBO RIDER",
    title: "Combo Rider (Helm + Sepatu) Jadi Rp 50.000",
    description:
      "Cuci 1 Sepatu Deep Cleaning + 1 Helm Half Face Reguler Wash dari total harga normal Rp 60.000 menjadi Rp 50.000 saja.",
    highlight: "Hemat Rp 10.000 per paket Combo Rider",
    ctaLabel: "Ambil Combo Rider",
    href: "/member",
    external: false,
    accentClass: "border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]",
  },
  {
    category: "Promo Pickup / Antar-Jemput Madiun",
    badge: "PICKUP MADIUN",
    title: "Gratis Antar-Jemput Minimal 2 Item",
    description:
      "Dapatkan layanan antar-jemput GRATIS untuk minimal order 2 pasang/item di area Kota Madiun (Kartoharjo, Manguharjo, Taman). Tambah item cucian dan kurir jemput langsung ke rumah!",
    highlight: "Berlaku untuk order pickup dari rumah min. 2 item",
    ctaLabel: "Pilih Lokasi Pickup",
    href: "/member",
    external: false,
    accentClass: "border-sky-500/50 bg-sky-500/10 text-sky-300",
  },
  {
    category: "Loyalty / Repeat Order",
    badge: "MEMBER STAMP • 5+1",
    title: "Member Stamp (Cuci 5x Gratis 1x)",
    description:
      "Setiap transaksi tercatat otomatis berdasarkan nomor WhatsApp pelanggan. Setelah 5 item selesai dicuci, item ke-6 GRATIS untuk layanan standar Rp 30.000 (Shoes Deep Cleaning atau Helmet Half Face).",
    highlight: "Plus Bonus 500 Poin daftar member & 10 pt/Rp 1.000",
    ctaLabel: "Daftar & Kumpulkan Stamp",
    href: "/register",
    external: false,
    accentClass: "border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#F59E0B]",
  },
  {
    category: "Promo Hari Sepi (Weekday / Happy Hour)",
    badge: "WEEKDAY HAPPY HOUR",
    title: "Senin–Rabu Hemat (Diskon Rp 5.000/item)",
    description:
      "Khusus barang yang masuk di hari Senin–Rabu pagi agar arus cucian harian tetap merata, pengerjaan lebih cepat, dan tidak menumpuk di akhir pekan.",
    highlight: "Diskon Rp 5.000/item tiap Senin–Rabu pagi",
    ctaLabel: "Klaim Happy Hour via WA",
    href: buildWhatsAppUrl(
      HELVIX_BRAND.adminWaNumber,
      "Halo Admin Helvix 👋 Saya ingin booking *Promo Senin–Rabu Hemat (Diskon Rp 5.000/item)*. Mohon infonya ya!"
    ),
    external: true,
    accentClass: "border-purple-500/50 bg-purple-500/10 text-purple-300",
  },
] as const;

const CARE_STEPS = [
  {
    step: "01",
    title: "Diterima",
    detail:
      "Barang diterima di outlet atau dijemput kurir pickup dan dicatat dengan nomor nota unik.",
  },
  {
    step: "02",
    title: "Dicuci (Deep Cleaning)",
    detail:
      "Dicuci satuan satu per satu sesuai material sepatu, tas, topi, atau helm (bukan kiloan).",
  },
  {
    step: "03",
    title: "Pengeringan / Finishing",
    detail:
      "Proses pengeringan higienis, pemeriksaan kerapian, dan penyemprotan parfum segar.",
  },
  {
    step: "04",
    title: "Siap Diambil / Siap Diantar",
    detail:
      "Barang siap diambil di rak outlet atau siap diantar kembali ke rumah Anda.",
  },
] as const;

function getCategoryIcon(category: string) {
  switch (category) {
    case "Shoes":
      return Footprints;
    case "Helmet":
      return HardHat;
    default:
      return ShoppingBag;
  }
}

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const [{ preview }, session] = await Promise.all([
    searchParams,
    getServerSession(),
  ]);

  if (session && preview !== "landing") {
    redirect(getDashboardPathForRole(session.role));
  }

  const services = await getActiveServices();

  const groupedServices = new Map<string, typeof services>();
  for (const service of services) {
    const existing = groupedServices.get(service.category) ?? [];
    existing.push(service);
    groupedServices.set(service.category, existing);
  }

  const adminWaUrl = buildWhatsAppUrl(
    HELVIX_BRAND.adminWaNumber,
    buildCustomerChatAdminMessage()
  );

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-50">
      <LandingNavbar
        sessionRole={session?.role ?? null}
        sessionName={session?.name ?? null}
      />

      <main>
        {/* BAGIAN AWAL: MENU CEK STATUS & PORTAL MEMBER / KASIR POS */}
        <section
          id="beranda"
          className="relative overflow-hidden border-b border-slate-800/80"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.20),_transparent_52%),radial-gradient(ellipse_at_bottom_right,_rgba(245,158,11,0.14),_transparent_50%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15 [background-image:repeating-linear-gradient(-35deg,transparent,transparent_36px,rgba(148,163,184,0.18)_36px,rgba(148,163,184,0.18)_37px)]"
          />

          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:py-14 lg:grid-cols-12 lg:items-start lg:px-8">
            {/* Kolom Kanan (Desktop) / Atas (Mobile): Menu Cek Status Langsung di Awal */}
            <div className="order-1 lg:order-2 lg:col-span-7 space-y-5">
              <WaOrderStatusLookup embedded />

              {/* Kartu Highlight Member & Pickup di bawah Cek Status */}
              <div className="rounded-3xl border border-[#10B981]/35 bg-gradient-to-br from-[#064E3B]/70 via-[#1E293B] to-[#0F172A] p-5 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <HelvixLogo size={38} />
                    <div>
                      <p className="text-sm font-extrabold tracking-wider text-white sm:text-base">
                        HELVIX MEMBER
                      </p>
                      <p className="text-xs text-[#10B981]">
                        Kumpulkan Poin &amp; Order Pickup dari Rumah
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#F59E0B]">
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    +500 Poin Daftar
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs text-slate-200">
                  <div className="flex items-start gap-2.5 rounded-2xl bg-[#0F172A]/80 p-3">
                    <Award
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-white">Poin Tiap Cuci Lunas</p>
                      <p className="text-slate-400">
                        10 poin / Rp 1.000, tukar potongan harga pickup.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl bg-[#0F172A]/80 p-3">
                    <Truck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-white">Pickup Kota Madiun</p>
                      <p className="text-slate-400">
                        Daftar pakai No. WA, Nama &amp; Password untuk order.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Kolom Kiri (Desktop) / Bawah (Mobile): Identitas Helvix & Portal Login */}
            <div className="order-2 lg:order-1 lg:col-span-5 space-y-5 text-center md:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#10B981]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Helvix Shoe, Bag, Hat &amp; Helmet Care • Madiun
              </p>

              <h1 className="text-3xl font-black uppercase leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-5xl">
                Cuci Satuan{" "}
                <span className="text-[#10B981]">Sepatu, Tas, Topi</span> &amp;
                Helm Madiun
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base md:mx-0">
                Lebih dari sekadar cuci — Helvix merawat barang kesayanganmu
                dengan sistem cuci satuan bersih &amp; higienis (tanpa kiloan
                dan tanpa treatment tambahan berisiko), lengkap dengan nota QR,
                tracking WhatsApp, dan Member berhadiah poin.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href={session?.role === "member" ? "/member" : "/register"}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 sm:text-sm"
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  {session?.role === "member"
                    ? "Dashboard Member"
                    : "Daftar Member (+500 Poin)"}
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-[#1E293B]/85 px-4 py-3 text-xs font-bold text-white transition-colors hover:border-[#10B981] hover:text-[#10B981] sm:text-sm"
                >
                  Login
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-slate-300 md:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Murni Cuci Satuan (Mulai Rp 20.000)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Siap Diambil / Siap Diantar
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* PROMO-PROMO HELVIX */}
        <section
          id="promo"
          className="scroll-mt-24 border-y border-slate-800/80 bg-[#0B1120] py-12 md:py-16"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
                <BadgePercent className="h-4 w-4" aria-hidden="true" />
                Promo &amp; Keuntungan Member
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                Promo Cuci Satuan Helvix
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                Berbagai promo spesial untuk member dan pelanggan cuci satuan di
                Kota Madiun.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {PROMOS.map((promo) => (
                <article
                  key={promo.title}
                  className="liquid-glass-prism flex flex-col justify-between rounded-[24px] p-5 space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold tracking-wide ${promo.accentClass}`}
                      >
                        {promo.badge}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {promo.category}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-white">
                      {promo.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {promo.description}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-slate-700/70 pt-3">
                    <p className="text-xs font-semibold text-slate-200">
                      {promo.highlight}
                    </p>
                    {promo.external ? (
                      <a
                        href={promo.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        {promo.ctaLabel}
                      </a>
                    ) : (
                      <Link
                        href={promo.href}
                        className="liquid-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-extrabold text-slate-950"
                      >
                        {promo.ctaLabel}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* TENTANG HELVIX */}
        <section id="tentang" className="scroll-mt-24 py-12 md:py-16">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-6">
                <p className="text-xs font-bold uppercase tracking-widest text-[#10B981]">
                  Tentang Helvix ({HELVIX_BRAND.tagline})
                </p>
                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                  Fokus Cuci Satuan Bersih, Aman &amp; Terpantau Real-Time
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  Berlokasi di {HELVIX_BRAND.address}, Helvix hadir khusus untuk
                  perawatan cuci satuan sepatu, tas, topi, dan helm. Setiap item
                  ditangani terpisah tanpa campur kiloan, dilengkapi catatan
                  kondisi serta pembaruan status hingga Siap Diambil / Siap
                  Diantar.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
                <div className="liquid-glass rounded-[22px] p-4 space-y-1.5">
                  <ShieldCheck
                    className="h-5 w-5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-white">
                    100% Cuci Satuan Biasa
                  </h3>
                  <p className="text-xs text-slate-300">
                    Jelas, aman, dan transparan tanpa sistem kiloan maupun
                    treatment tambahan berisiko.
                  </p>
                </div>

                <div className="liquid-glass rounded-[22px] p-4 space-y-1.5">
                  <Clock
                    className="h-5 w-5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-white">
                    Pantau dari Mana Saja
                  </h3>
                  <p className="text-xs text-slate-300">
                    Cukup masukkan nomor WA atau buka link tracking untuk lihat
                    jam pencucian real-time (WIB).
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CARE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 space-y-2"
                >
                  <span className="inline-block font-mono text-xs font-extrabold text-[#10B981]">
                    TAHAP {item.step}
                  </span>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRICELIST CUCI BIASA SAJA (TANPA ADDITIONAL TREATMENT) */}
        <section
          id="layanan"
          className="scroll-mt-24 border-t border-slate-800/80 bg-[#0B1120] py-12 md:py-16"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#10B981]">
                  Pricelist Resmi Helvix
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Harga Cuci Satuan (Tanpa Additional Treatment)
                </h2>
                <p className="mt-1.5 text-sm text-slate-300">
                  Hanya 7 layanan cuci biasa satuan untuk Sepatu, Topi &amp; Tas,
                  serta Helm — harga langsung dari sistem kasir Helvix.
                </p>
              </div>
              <Link
                href="/member"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Pesan Pickup Sekarang
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from(groupedServices.entries()).map(([category, items]) => {
                const CategoryIcon = getCategoryIcon(category);

                return (
                  <div
                    key={category}
                    className="rounded-3xl border border-slate-700/80 bg-[#1E293B] p-5 space-y-4"
                  >
                    <div className="flex items-center gap-2.5 border-b border-slate-700/70 pb-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
                        <CategoryIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-base font-extrabold uppercase tracking-wide text-white">
                          {category}
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {category === "Helmet"
                            ? "Reguler Wash"
                            : "Deep Cleaning"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {items.map((service) => (
                        <div
                          key={service.id}
                          className="flex items-baseline justify-between gap-3 rounded-xl bg-[#0F172A] px-3.5 py-3"
                        >
                          <div>
                            <p className="text-sm font-bold text-white">
                              {service.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              per {service.unit}
                            </p>
                          </div>
                          <p className="text-sm font-extrabold text-[#10B981] tabular-nums">
                            {formatRupiah(service.price)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* LOKASI & FOOTER */}
        <section
          id="lokasi"
          className="scroll-mt-24 border-t border-slate-800 py-12 md:py-16"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 rounded-3xl border border-slate-700/80 bg-[#1E293B] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-7">
                <div className="flex items-center gap-3">
                  <HelvixLogo size={42} />
                  <div>
                    <h2 className="text-xl font-extrabold text-white">
                      Outlet {HELVIX_BRAND.displayName} Kota Madiun
                    </h2>
                    <p className="text-xs font-semibold text-[#10B981]">
                      {HELVIX_BRAND.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-sm text-slate-200">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <span>{HELVIX_BRAND.address}</span>
                </div>

                <p className="text-xs text-slate-400">
                  WhatsApp Admin: {HELVIX_BRAND.adminWaDisplay} • Drop langsung
                  ke outlet atau pesan pickup dari rumah melalui Dashboard
                  Member.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row lg:col-span-5 lg:justify-end">
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(HELVIX_BRAND.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:border-slate-500"
                >
                  <MapPin className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                  Buka Google Maps
                </a>
                <a
                  href={adminWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat Admin Helvix
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-[#090E1A] py-6 text-xs text-slate-400">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {HELVIX_BRAND.name} •{" "}
            {HELVIX_BRAND.address}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="#cek-status" className="hover:text-white">
              Cek Status WA
            </a>
            <Link href="/register" className="hover:text-white">
              Daftar Member
            </Link>
            <Link
              href={
                session
                  ? session.role === "admin"
                    ? "/orders"
                    : session.role === "karyawan"
                      ? "/karyawan"
                      : "/member"
                  : "/login"
              }
              className="font-semibold text-[#10B981] hover:text-emerald-300"
            >
              {session ? "Dashboard" : "Login"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
