# PRD: Helvix POS & Order Tracker

Aplikasi web mobile-first (PWA / Responsive Web App) untuk usaha cuci sepatu, tas, topi, dan helm **Helvix**.

| Info | Detail |
|---|---|
| Brand | **HELVIX** (#TrustInHelvix) |
| Alamat | Jl. Gambirsawit Utara No. 2B, Kota Madiun |
| WhatsApp Admin | 0877-2253-5322 (format `6287722535322`) |
| Zona waktu | Asia/Jakarta (WIB) |
| Mata uang | Rupiah, format `Rp 30.000` |
| Bahasa UI | Indonesia |

**Ruang lingkup:** murni cuci satuan. TIDAK ADA hitungan kiloan dan TIDAK ADA menu Additional Treatment (Whitening, Unyellowing, Repaint, Custom Paint).

---

## 1. Identitas Visual & UI/UX

- **Tema:** Modern Dark Mode
  - Latar belakang: `#0F172A` (alternatif `#111827`)
  - Kartu: `#1E293B`
  - Teks: putih bersih
  - Aksen / tombol aksi utama: hijau emerald `#10B981`
  - Peringatan: kuning/oranye (`#F59E0B`)
- **Layout:** mobile-first dengan *Bottom Navigation Bar* 4 menu: **Order**, **+ Baru**, **Rekap**, **Layanan**
- **Header:** logo/nama **HELVIX**, ringkasan hari ini:
  - jumlah order aktif
  - total tagihan belum dibayar
- Tombol minimal tinggi 44px, nyaman dipakai satu tangan.

---

## 2. Daftar Layanan & Harga (Tetap)

| # | Kategori | Layanan | Harga | Satuan |
|---|---|---|---|---|
| 1 | Shoes | Deep Cleaning | Rp 30.000 | pasang |
| 2 | Hat & Bag | Hat (Deep Cleaning) | Rp 20.000 | pcs |
| 3 | Hat & Bag | White Hat (Deep Cleaning) | Rp 25.000 | pcs |
| 4 | Hat & Bag | Hand Bag (Deep Cleaning) | Rp 30.000 | pcs |
| 5 | Hat & Bag | Backpacker (Deep Cleaning) | Rp 35.000 | pcs |
| 6 | Helmet | Half Face (Reguler Wash) | Rp 30.000 | pcs |
| 7 | Helmet | Full Face (Reguler Wash) | Rp 40.000 | pcs |

Menu **Layanan** menampilkan katalog ini (read-only untuk v1). Harga disimpan di database agar mudah diubah nanti.

---

## 3. Fitur Utama

### A. Form Order Baru (`+ Baru`)

- **Data pelanggan:** nama + nomor WhatsApp. Normalisasi otomatis ke format `628...` (`0877...` → `62877...`, buang spasi/strip/`+`).
- **Pilih layanan:** 7 layanan dengan counter `-  jumlah  +`. Boleh campur beberapa jenis dalam 1 nota (contoh: 2 Shoes Deep Cleaning + 1 Helmet Full Face).
- **Catatan kondisi / detail item (opsional):** teks bebas untuk merk/warna/kondisi (contoh: *"Nike Air Force 1 putih, tali kotor"*).
- **Estimasi selesai:** tanggal & jam.
- **Lokasi rak:** nomor/kode rak penyimpanan.
- **Pembayaran:**
  - Status: **Lunas**, **DP**, **Bayar Saat Ambil**
  - Metode: **Tunai**, **QRIS**, **Transfer**
  - Jika DP: input nominal DP, sisa tagihan dihitung otomatis.
- **Kalkulasi real-time** total harga + tombol **Simpan Order**.
- **Validasi:** nama wajib, nomor WA valid, minimal 1 item (qty > 0).

### B. Nota WhatsApp Sekali Klik (`Kirim Nota WA`)

Tersedia setelah order disimpan dan di halaman detail order. Membuka `https://wa.me/<nomor>?text=<pesan ter-encode>`.

Template pesan:

```text
Halo *[Nama Pelanggan]* 👋
Terima kasih sudah mempercayakan perawatan barangmu di *Helvix*!

*Nota #[Nomor_Nota]* • [Tanggal]
*Rincian:*
- [Qty]x [Nama Layanan] = Rp [Subtotal]
*(Catatan: [Detail Barang])*

*Total:* Rp [Total_Harga] ([Status_Bayar])
*Estimasi Selesai:* [Hari, Tanggal & Jam]

Cek status cucianmu secara real-time di sini:
[Link_Tracking_Publik]

Jl. Gambirsawit Utara No. 2B, Kota Madiun
#TrustInHelvix
```

### C. Halaman Tracking Publik (tanpa login)

- URL unik: `/track/[token]`. **Token acak dan tidak bisa ditebak** (bukan nomor urut).
- Menampilkan: nama pelanggan, nomor nota, timeline vertikal dengan timestamp (hari & jam) tiap tahap:
  1. **Diterima**: waktu order masuk
  2. **Dicuci**: proses deep cleaning / wash
  3. **Pengeringan / Finishing**: pengeringan & parfum
  4. **Siap Diambil**: barang sudah di rak
  5. **Sudah Diambil**: transaksi selesai
- Ringkasan item, total tagihan, status pembayaran.
- Tombol **"Chat Admin Helvix"** → WA `6287722535322`.
- Halaman ini hanya menampilkan data minimum (jangan tampilkan nomor WA pelanggan penuh).

### D. Papan Order & Pengingat Ambil (`Order`)

- Tab filter: **Semua, Diterima, Dicuci, Finishing, Siap Diambil, Selesai**.
- Detail order: 1 tombol untuk memajukan status ke tahap berikutnya (contoh: "Pindah ke Siap Diambil"), otomatis merekam waktu saat itu.
- **Alert Barang Mengendap (> 3 hari):** order berstatus *Siap Diambil* lebih dari 3 hari → banner kuning/oranye di atas papan + tombol **"Ingatkan via WA"** (pesan pengingat pengambilan via `wa.me`).

### E. Rekap Keuangan (`Rekap`)

- Filter tanggal: Harian & Bulanan.
- **Uang masuk** dipisah per metode (Tunai, QRIS, Transfer) untuk mencocokkan laci kasir.
- **Statistik:** jumlah order masuk & total item dicuci.
- **Daftar pembayaran hari ini:** jam + metode bayar.
- **Daftar belum lunas:** order Belum Bayar / DP + tombol **"Tagih"** (pengingat tagihan via WA).

---

## 4. Model Data (usulan)

```text
services        id, category, name, price, unit, sort_order, is_active
orders          id, invoice_no (unik, mis. HLX-20260101-001), track_token (unik, acak),
                customer_name, customer_phone, notes, est_done_at, rack_code,
                total, paid_amount, payment_status (lunas|dp|bayar_saat_ambil),
                status (diterima|dicuci|finishing|siap_diambil|diambil), created_at
order_items     id, order_id, service_id, service_name, unit_price, qty, subtotal, item_note
status_logs     id, order_id, status, changed_at
payments        id, order_id, amount, method (tunai|qris|transfer), paid_at
```

Catatan: simpan `service_name` dan `unit_price` di `order_items` (snapshot) supaya nota lama tidak berubah saat harga diubah.

---

## 5. Tech Stack

- **Next.js (App Router)** + React + **Tailwind CSS** + **Lucide Icons**
- **Supabase / PostgreSQL** (atau Prisma) untuk database dan tracking publik
- **Seed data:** 3-4 transaksi contoh Helvix dengan status berbeda (termasuk 1 order *Siap Diambil* > 3 hari dan 1 order DP) agar aplikasi langsung bisa diuji.

---

## 6. Kriteria Selesai (Acceptance Criteria)

- [ ] Bisa membuat order dengan campuran layanan; total benar secara real-time.
- [ ] Nomor WA otomatis ternormalisasi ke `628...`.
- [ ] Tombol Kirim Nota WA membuka WhatsApp dengan pesan sesuai template.
- [ ] Link `/track/[token]` terbuka tanpa login dan menampilkan timeline + timestamp.
- [ ] Satu tombol memajukan status dan mencatat waktu.
- [ ] Banner > 3 hari muncul untuk order Siap Diambil yang mengendap.
- [ ] Rekap harian terpisah per metode bayar dan daftar belum lunas dengan tombol Tagih.
- [ ] Tampilan nyaman di layar HP 360px, tema gelap konsisten.
- [ ] Tidak ada fitur kiloan / Additional Treatment.
