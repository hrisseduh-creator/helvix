# HELVIX POS & Order Tracker

Aplikasi web mobile-first (PWA) untuk kasir dan pelacak order cuci satuan sepatu, tas, topi, dan helm **Helvix** (Jl. Gambirsawit Utara No. 2B, Kota Madiun • `#TrustInHelvix`).

## Fitur Utama

- **Landing Page (`/`):** Profil Helvix, promo cuci satuan, pricelist 7 layanan cuci biasa (tanpa Additional Treatment) langsung dari database, dan **Cek Status Pesanan menggunakan No. WA** (`081245631235 (contoh)`).
- **Autentikasi WA + Password (`/login`, `/register`, `/lupa-password`):** Seluruh akses Member dan Kasir/Admin POS login memakai nomor WhatsApp dan password, lengkap dengan registrasi member baru (bonus 500 poin) dan reset password 6 digit.
- **Dashboard Member (`/member`):** Tampilan ala Alfagift berisi kartu tier & saldo **Helvix Poin**, riwayat poin, daftar pesanan, serta form **Order Pickup dari Rumah** (pilih area pickup Kota Madiun, alamat, jadwal jemput, dan tukar poin).
- **Order (`/orders`):** Papan order kasir dengan 6 tab filter status (*Semua, Diterima, Dicuci, Finishing, Siap Diambil / Siap Diantar, Selesai*), pencarian nama/nota/rak, peringatan > 3 hari + **Ingatkan via WA**, serta detail order (`/orders/[id]`).
- **+ Baru (`/baru`):** Form kasir cuci satuan (tanpa kiloan & tanpa additional treatment), normalisasi otomatis nomor WhatsApp ke `628...`, counter `+/-`, kalkulasi total & sisa DP secara real-time, serta tombol **Kirim Nota WA** sesuai template.
- **Tracking Publik (`/track/[token]`):** Halaman tanpa login dengan token acak 16 karakter (tidak bisa ditebak), timeline vertikal 5 tahap beserta timestamp WIB, ringkasan item & tagihan (tanpa nomor WA pelanggan), dan tombol **Chat Admin Helvix**.
- **Rekap (`/rekap`):** Filter harian dan bulanan dalam zona waktu `Asia/Jakarta` (WIB), pemisahan uang masuk per metode (`Tunai`, `QRIS`, `Transfer`), statistik order & item, daftar pembayaran, serta daftar belum lunas dengan tombol **Tagih** via WA.
- **Layanan (`/layanan`):** Katalog 7 layanan tetap Helvix dari database.

## Menjalankan Secara Lokal

1. Salin konfigurasi environment:
   ```bash
   cp .env.example .env.local
   cp .env.example .env
   ```
   *(Default memakai PostgreSQL melalui container Docker Desktop `helvix-postgres` di `localhost:5433`: `DATABASE_URL="postgresql://helvix:helvix@localhost:5433/helvix?schema=public"`.)*

2. Install dependencies, jalankan migrasi, dan isi data awal (seed 7 layanan + 4 transaksi contoh):
   ```bash
   npm install
   npx prisma migrate dev
   npm run db:seed
   ```

3. Jalankan server development:
   ```bash
   npm run dev
   ```

4. Pengujian, lint, dan build produksi:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Catatan & Asumsi

Detail asumsi teknis dan skema PostgreSQL/Supabase (termasuk kebijakan RLS) tersedia di [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md) dan [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql).
