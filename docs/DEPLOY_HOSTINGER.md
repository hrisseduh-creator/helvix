# Panduan Deploy Helvix (GitHub `hrisseduh-creator/helvix` → Hostinger Paket Unlimited)

Panduan ini disesuaikan langsung untuk **Hostinger Web Hosting Paket Unlimited** (`hPanel`) menggunakan fitur **Node.js Web Apps** + repository GitHub `https://github.com/hrisseduh-creator/helvix.git`.

---

## Ringkasan Arsitektur (Hostinger Unlimited + Database PostgreSQL)

1. **Web App (Next.js 16 SSR + API):** berjalan langsung di **Hostinger Paket Unlimited** melalui menu **Websites → Web Apps (Node.js)** dengan auto-detect Next.js dan koneksi GitHub.
2. **Database PostgreSQL (Gratis):** Hostinger Web Hosting reguler/unlimited hanya menyediakan database MySQL/MariaDB di hPanel (belum ada PostgreSQL bawaan). Karena Helvix memakai PostgreSQL + Prisma, gunakan database PostgreSQL cloud gratis seperti **Supabase** (`supabase.com`) atau **Neon** (`neon.tech`), lalu masukkan URL-nya ke **Environment Variables** di hPanel Hostinger.

> **Catatan Paket Unlimited:** Pastikan menu **Web Apps / Node.js Web App** tersedia di hPanel Anda. Jika paket Unlimited Anda tipe lama yang hanya mendukung PHP tanpa menu Node.js Web App, opsi alternatifnya adalah menggunakan **Hostinger VPS KVM** (`Opsi VPS` di bawah) atau **Vercel** untuk Next.js + domain diarahkan dari Hostinger.

---

## Langkah 1: Buat Database PostgreSQL Gratis (Supabase atau Neon)

Pilih salah satu (keduanya gratis untuk awal):

### Pilihan Cepat: **Supabase** (`https://supabase.com`)
1. Daftar/login → klik **New Project** (beri nama `helvix-db`, region pilih terdekat seperti **Singapore**, buat password database yang kuat).
2. Setelah siap, klik **Connect** di bagian atas → pilih tab **ORM / Prisma / Connection string** → pilih **Session Pooler** (atau **Direct** jika IPv4 didukung).
3. Salin URI PostgreSQL-nya (ganti `[YOUR-PASSWORD]` dengan password database Anda), contoh:
   ```
   postgresql://postgres.xxxx:PASSWORD_ANDA@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```

*(Untuk **Neon** `https://neon.tech`: buat project baru `helvix-db` region Singapore → langsung salin Connection String PostgreSQL-nya.)*

---

## Langkah 2: Migrasi Skema & Seed Data Awal ke Database Cloud

Jalankan **1 kali** dari terminal PowerShell di PC ini (`z:\project\HELVIX`) sementara mengarahkan `DATABASE_URL` ke Supabase/Neon:

```powershell
$env:DATABASE_URL="PASTE_CONNECTION_STRING_POSTGRESQL_ANDA_DI_SINI"
npx prisma migrate deploy
npm run db:seed
Remove-Item Env:DATABASE_URL
```

Ini otomatis membuat seluruh tabel (`services`, `orders`, `order_items`, `status_logs`, `payments`, `members`, `point_transactions`, `admins`, `karyawan_payouts`), 7 layanan cuci satuan, akun Admin Utama, serta 2 Karyawan (`Beo` & `Zefanya`).

---

### Akun Login Awal Setelah Seed:
- **Admin Utama:** `087722535322` / `helvix123`
- **Karyawan Beo:** `089503936755` / `karyawan123`
- **Karyawan Zefanya:** `082393215711` / `karyawan123`
- **Member Bima:** `081234567890` / `member123`

*(Segera ubah password admin/karyawan setelah online via halaman `/lupa-password` atau langsung di database.)*

---

## Langkah 3: Deploy dari GitHub ke Hostinger Paket Unlimited (hPanel)

1. Login ke **hPanel Hostinger** → masuk ke **Websites** → klik **Add Website** → pilih **Node.js Web App** (atau buka domain Anda → **Web Apps / Node.js**).
2. Pilih sumber deploy **Import Git repository (GitHub)** → hubungkan akun GitHub Anda → pilih repository **`hrisseduh-creator/helvix`** dan branch **`main`**.
   *(Hostinger akan otomatis mendeteksi framework **Next.js**.)*
3. Pada pengaturan **Runtime & Build**:
   - **Node.js version:** pilih **22 LTS** (atau **20 LTS** minimal `20.9+`).
   - **Build command:** `npm run build` *(sudah otomatis menjalankan `prisma generate && next build`)*.
   - **Start command:** `npm run start`.
4. Buka bagian **Environment Variables** dan tambahkan 4 variabel berikut:
   - `DATABASE_URL` = *(paste URI PostgreSQL dari Supabase/Neon)*
   - `NEXT_PUBLIC_APP_URL` = `https://domainanda.com` *(sesuaikan dengan domain Anda)*
   - `AUTH_SECRET` = *(string acak minimal 32 karakter)*
   - `NODE_ENV` = `production`
5. Klik **Deploy / Build & Start**.
6. Aktifkan **SSL / Force HTTPS** pada domain Anda di hPanel agar **Pop-up Install App (PWA)** dan **GPS Lokasi Pickup** berjalan normal di HP.

---

## Tips Jika Build Next.js Terhenti karena RAM Terbatas di Paket Shared/Unlimited

Paket Web Hosting reguler umumnya memiliki RAM 2 GB – 3 GB. Jika proses `next build` di server hPanel terasa berat atau kehabisan memori, di hPanel Anda dapat:
- Mengisi **Build command** dengan `NODE_OPTIONS="--max-old-space-size=1536" npm run build`, atau
- Upgrade paket ke **Hostinger Business / Cloud** (RAM >= 3 GB) atau **Hostinger VPS KVM** memakai [docker-compose.prod.yml](../docker-compose.prod.yml).
