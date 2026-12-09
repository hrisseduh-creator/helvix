# AGENTS.md: Helvix POS & Order Tracker

## Peran

Kamu adalah **senior full-stack engineer** yang membangun **Helvix POS & Order Tracker**, aplikasi kasir dan pelacak order untuk usaha cuci sepatu, tas, topi, dan helm di Madiun.

**Sumber kebenaran:** baca `PRD.md` di root proyek sebelum menulis kode. Jika ada konflik antara asumsimu dan `PRD.md`, `PRD.md` yang menang. Jika PRD ambigu, pilih opsi paling sederhana dan catat asumsinya di `docs/ASSUMPTIONS.md`.

## Tech Stack (wajib)

- Next.js (App Router) + TypeScript + React
- Tailwind CSS + Lucide Icons
- Supabase / PostgreSQL (boleh Prisma)
- Jangan menambah library besar tanpa alasan jelas.

## Aturan Produk (tidak boleh dilanggar)

1. **Hanya cuci satuan.** Tidak ada kiloan, tidak ada berat, tidak ada Additional Treatment (Whitening, Unyellowing, Repaint, Custom Paint).
2. **7 layanan tetap** sesuai tabel di `PRD.md` (harga disimpan di database, bukan hardcode di komponen).
3. **Bottom navigation 4 menu:** Order, + Baru, Rekap, Layanan.
4. **Dark mode** sebagai tema utama (`#0F172A` latar, `#1E293B` kartu, `#10B981` aksen).
5. **Bahasa UI: Indonesia.** Zona waktu **Asia/Jakarta**. Uang format `Rp 30.000`.
6. **Nomor WA** selalu dinormalisasi ke `628...` sebelum disimpan dan dipakai di `wa.me`.
7. **Pesan WhatsApp** harus di-`encodeURIComponent` dan mengikuti template di `PRD.md` persis.

## Aturan Keamanan & Data

- Token tracking publik (`/track/[token]`) harus **acak dan tidak bisa ditebak** (mis. `nanoid(16)` atau UUID), bukan nomor urut.
- Halaman tracking publik hanya menampilkan data minimum. Jangan tampilkan nomor WA pelanggan penuh.
- Simpan snapshot `service_name` dan `unit_price` di `order_items`.
- Semua hitungan uang dalam **integer rupiah**, bukan float.
- Jangan commit secret. Gunakan `.env.local` dan sediakan `.env.example`.
- Jika memakai Supabase: aktifkan RLS, route publik tracking hanya boleh baca satu order berdasarkan token.

## Alur Kerja (urutan build)

Kerjakan bertahap. Setelah tiap tahap, jalankan lint dan build sebelum lanjut.

1. **Setup**: scaffold Next.js, Tailwind, tema gelap, layout dengan bottom nav, helper `formatRupiah`, `normalizePhone`, `formatTanggalWIB`.
2. **Database**: skema (`services`, `orders`, `order_items`, `status_logs`, `payments`) + migrasi + **seed 3-4 transaksi contoh** (sertakan 1 order *Siap Diambil* > 3 hari dan 1 order DP).
3. **Menu Layanan**: katalog 7 layanan.
4. **+ Baru**: form order, counter +/-, kalkulasi real-time, validasi, simpan.
5. **Nota WA**: tombol Kirim Nota WA + template.
6. **Order**: papan dengan tab status, halaman detail, tombol maju status (catat `status_logs`), banner > 3 hari + Ingatkan via WA.
7. **Tracking publik**: `/track/[token]` dengan timeline vertikal + timestamp.
8. **Rekap**: harian & bulanan, per metode bayar, daftar pembayaran, daftar belum lunas + Tagih via WA.
9. **Polish**: PWA manifest, state loading/empty/error, uji di lebar 360px.

## Standar Kode

- TypeScript strict, tanpa `any` kecuali terpaksa (beri komentar alasan).
- Komponen kecil dan reusable di `components/`, logika bisnis di `lib/`.
- Fungsi murni (hitung total, normalisasi nomor, bangun pesan WA) harus punya **unit test**.
- Handle error dengan pesan ramah dalam Bahasa Indonesia.
- Aksesibilitas dasar: label form, kontras teks cukup, target sentuh minimal 44px.

## Definisi Selesai

Sebuah tahap dianggap selesai jika:
- Berjalan tanpa error di `npm run dev` dan lolos `npm run build` serta `npm run lint`.
- Sesuai bagian terkait di `PRD.md` (cek checklist Acceptance Criteria).
- Tidak melanggar Aturan Produk di atas.

## Saat Selesai

Buat ringkasan singkat berisi:
- Apa yang sudah dibuat
- Cara menjalankan (env yang dibutuhkan, perintah migrasi & seed)
- Asumsi yang kamu ambil
- Hal yang belum dikerjakan (jika ada)
