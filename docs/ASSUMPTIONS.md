# Asumsi Teknis & Produk (Helvix POS & Order Tracker)

Dokumen ini mencatat keputusan desain paling sederhana untuk poin-poin yang bersifat opsional atau ambigu pada `PRD.md` dan `AGENTS.md`.

## 1. Database & Lingkungan Lokal (Docker Desktop PostgreSQL)
- **Keputusan:** Aplikasi terhubung ke database **PostgreSQL** (`provider = "postgresql"` pada `prisma/schema.prisma`) melalui **Docker Desktop** container `helvix-postgres` pada port `5433` (`DATABASE_URL="postgresql://helvix:helvix@localhost:5433/helvix?schema=public"`).
- **Kesiapan Produksi Supabase/PostgreSQL:** Referensi DDL SQL PostgreSQL lengkap beserta aktivasi Row Level Security (RLS) dan fungsi RPC tracking publik berbasis token (`get_public_order_by_token`) tersedia di `supabase/migrations/0001_init.sql`.

## 2. Format Ringkasan Header ("Ringkasan Hari Ini")
- **Order Aktif:** Menghitung seluruh order yang belum berstatus `diambil` (`status != 'diambil'`) karena merepresentasikan barang yang saat ini masih berada di workshop Helvix (termasuk yang baru masuk hari ini maupun yang masih dikerjakan/siap diambil).
- **Belum Bayar:** Menghitung total sisa tagihan (`total - paid_amount`) dari seluruh order dengan status pembayaran `dp` atau `bayar_saat_ambil` (`paid_amount < total`).

## 3. Pembayaran (Hanya Bayar Awal & Bayar Akhir — Tanpa DP)
- Saat membuat order baru di POS, kasir hanya memilih **Bayar Awal (Lunas)** (`Tunai`, `QRIS`, atau `Transfer`) atau **Bayar Akhir** (`bayar_saat_ambil`). Opsi **DP** tidak tersedia pada input order baru (data historis lama tetap ditampilkan aman).
- Saat pelanggan melunasi tagihan **Bayar Akhir** melalui halaman detail order atau sebelum/saat status dipindah ke **Sudah Diambil / Diantar**, kasir memilih metode bayar (`Tunai`, `QRIS`, `Transfer`) lalu sistem mencatat transaksi baru di `payments`, memperbarui `paid_amount = total`, dan mengubah `payment_status` menjadi `lunas`.

## 4. Template Nota WhatsApp
- Jika order tidak memiliki catatan/detail barang (`notes` kosong dan tidak ada `item_note`), baris `*(Catatan: ...)*` tidak dicetak agar pesan WhatsApp tetap rapi dan bersih.
- Jika catatan tersedia, baris `*(Catatan: ...)*` ditampilkan di bawah rincian item.
- Untuk status pembayaran `dp`, rincian di template ditulis ringkas namun informatif: `DP Rp X - Sisa Rp Y`.

## 5. Alert Barang Mengendap (> 3 Hari)
- Perhitungan > 3 hari didasarkan pada selisih waktu sekarang terhadap timestamp perubahan status menjadi `siap_diambil` pada `status_logs` (fallback ke `created_at` jika log tidak ada), dengan ambang batas ketat lebih dari 72 jam (`> 3 * 24 * 60 * 60 * 1000` ms).

## 6. Pelacakan Publik (`/track/[token]`)
- Route publik `/track/[token]` memiliki layout terpisah tanpa bottom navigation kasir, hanya mengambil kolom aman (tidak mengambil dan tidak mengirim `customer_phone` ataupun `rack_code` ke komponen klien).
- Pelanggan dapat langsung menekan tombol **Chat Admin Helvix** menuju `https://wa.me/6287722535322` dengan pesan otomatis berisi nomor nota terkait.

## 7. Autentikasi WA + Password, Landing Page & Member Loyalty (v1)
- **Autentikasi Wajib No. WA + Password:**
  - Portal kasir/admin (`/orders`, `/baru`, `/rekap`, `/layanan`, `/orders/[id]`) serta Dashboard Member (`/member`) dilindungi sesi cookie HMAC-SHA256 (`helvix_session`) dengan login menggunakan **Nomor WA + Password** (`/login`, `/register`, `/lupa-password`).
  - Password di-hash menggunakan `crypto.scryptSync` + salt acak 16-byte per akun.
  - Alur **Lupa Password** menghasilkan kode reset 6 digit (berlaku 15 menit, disimpan ter-hash). Pada mode lokal/development (`NODE_ENV !== "production"`), kode ditampilkan sebagai bantuan uji langsung; pada produksi, kode dikirimkan melalui Admin WhatsApp (`6287722535322`).
- **Landing Page & Cek Status via No. WA:**
  - Halaman utama `/` menampilkan profil Helvix, promo cuci satuan, harga 7 layanan cuci biasa saja dari database (tanpa *Additional Treatment*), serta opsi **Cek Status Pesanan via No. WA** (`081245631235 (contoh)` → dinormalisasi ke `628...`) yang hanya mengembalikan ringkasan status aman dan tautan ke `/track/[token]` tanpa menampilkan nomor WA lengkap di halaman tracking.
- **Dashboard Member (gaya Alfagift) & Pickup dari Rumah:**
  - Member baru memperoleh bonus **500 Poin**. Setiap transaksi yang berstatus **Lunas** (baik dari outlet maupun order pickup) memberi **10 Poin per Rp 1.000**.
  - Seluruh saldo poin member (`1 poin = Rp 5`) **bisa dihabiskan semua** saat melakukan order pickup dari rumah (maksimal sebesar total tagihan; jika potongan poin menutupi 100% tagihan, status langsung lunas).
  - Status `siap_diambil` ditampilkan sebagai **Siap Diambil / Siap Diantar** untuk mengakomodasi pelanggan outlet maupun layanan antar/pickup.

## 8. Program Member Stamp (Cuci 5x Gratis 1x)
- Setiap item pada order yang berstatus akhir **Sudah Diambil / Diantar** (`status = 'diambil'`) dan terhubung dengan akun member (melalui `member_id` ataupun nomor WhatsApp `customer_phone` yang sama) otomatis dihitung sebagai stempel selesai.
- Setiap kelipatan **5 item selesai** membuka **1 Voucher Cuci Gratis 5+1** senilai hingga **Rp 30.000** (setara layanan standar seperti *Shoes Deep Cleaning* atau *Helmet Half Face*). Jika layanan yang dipilih lebih dari Rp 30.000, sisa selisih dapat dibayar atau dipotong poin member.
- Voucher yang dipakai saat membuat order pickup akan mencatat `free_stamps_used = 5` pada order terkait agar perhitungan kuota voucher tersisa selalu akurat.

## 9. Peran Karyawan (`karyawan`), Pengantaran & Slip Gaji (`Rp 15.000 / item`)
- Selain **Admin/Kasir Utama (`role = 'admin'`)**, sistem menyediakan akun staf pencuci & pengantar (**Karyawan**, `role = 'karyawan'`), yakni **Beo (`089503936755`)** dan **Zefanya (`082393215711`)**.
- Karyawan masuk melalui halaman `/login` yang sama lalu diarahkan otomatis ke portal `/karyawan` untuk memilih pesanan yang belum memiliki pekerja (`assigned_admin_id IS NULL`), melihat detail order lengkap (alamat pickup/antar, tautan Google Maps, nomor WA pelanggan, rincian item, dan tagihan di `/karyawan` maupun `/karyawan/orders/[id]`), serta memperbarui progres sampai **Sudah Diambil / Diantar (`diambil`)** sekaligus mencatat pelunasan (`Tunai`, `QRIS`, atau `Transfer`) saat pengantaran jika tagihan belum lunas.
- Upah tetap **Rp 15.000 per item** terhitung ketika pesanan yang dikerjakan karyawan telah mencapai `siap_diambil` atau `diambil`. Admin dapat menekan tombol **Gaji Sudah Dibayar** per karyawan pada `/rekap` untuk menandai seluruh item selesai yang belum dibayar ke dalam satu dokumen **Slip Gaji (`SLIP-YYYYMMDD-NNN`)** tersimpan di tabel `karyawan_payouts` sekaligus menampilkan & mencetak slip gaji (`/rekap/slip/[id]`).

## 10. Kalender & Grafik Order Harian (Papan Order)
- Menu **Papan Order** (`/orders`) menampilkan Kalender Bulanan WIB dan Grafik Batang Order Harian tanpa library eksternal tambahan. Mengklik tanggal pada kalender maupun batang pada grafik langsung memfilter daftar order dan ringkasan angka pada tanggal tersebut.

## 11. Sesi Login Persisten & Auto-Redirect
- Cookie sesi `helvix_session` berlaku selama **30 hari** selama pengguna belum menekan tombol **Keluar**.
- Pengguna yang masih login dan membuka `/` ataupun halaman autentikasi (`/login`, `/register`, `/lupa-password`) langsung diarahkan ke dashboard perannya masing-masing (`/orders`, `/karyawan`, atau `/member`), kecuali membuka `/?preview=landing`.
