# Panduan Hosting Helvix POS & Order Tracker (Dari GitHub ke Hostinger)

Aplikasi Helvix dibangun dengan **Next.js 16 (App Router Full-Stack / SSR + API Routes)**, **Prisma 6**, dan **PostgreSQL**. Alur paling rapi dan aman adalah: **PC Lokal → Push ke GitHub (Private) → Deploy ke Hostinger**.

---

## Langkah 1: Push Project dari PC Ini ke GitHub

Repository Git lokal sudah diinisialisasi pada branch `main` dengan `.gitignore` yang **memblokir `.env` dan `.env.local`** agar password/secret database lokal tidak pernah bocor ke GitHub.

1. Buka https://github.com/new dan buat repository baru:
   - **Repository name:** `helvix-pos` (disarankan pilih **Private**)
   - **Jangan** centang *Add a README*, *.gitignore*, atau *License* (biarkan kosong).
2. Di terminal PowerShell di folder `z:\project\HELVIX`, hubungkan remote GitHub Anda lalu push:
   ```powershell
   git remote add origin https://github.com/USERNAME_GITHUB_ANDA/helvix-pos.git
   git push -u origin main
   ```

*(Jika diminta login GitHub di browser/GCM, klik Sign in with browser atau gunakan Personal Access Token.)*

---

## Langkah 2: Pilih Jalur Hosting di Hostinger

Karena Next.js SSR + PostgreSQL membutuhkan Node.js 22 & database PostgreSQL:
- **Shared Web Hosting PHP biasa:** tidak mendukung Next.js SSR & PostgreSQL.
- **Opsi A — Hostinger VPS (KVM Ubuntu) + Docker + Auto-Deploy GitHub:** paling stabil, bebas kelola PostgreSQL + Nginx SSL gratis.
- **Opsi B — Hostinger Business / Cloud (*Node.js Web App*) + Supabase PostgreSQL:** langsung menghubungkan repo GitHub dari menu hPanel Hostinger.

> **Penting:** Pastikan domain memakai **HTTPS (SSL aktif)** agar **Pop-up Install App (PWA)** dan **GPS Lokasi Saya** di dashboard Member berjalan penuh di HP.

---

## Opsi A: Dari GitHub ke Hostinger VPS (Ubuntu + Docker + Nginx SSL)

File `Dockerfile`, `docker-compose.prod.yml`, dan `.github/workflows/deploy-hostinger.yml` sudah tersedia di repo.

### 1. Setup Awal di VPS Hostinger (Sekali Saja)
Login SSH ke VPS Ubuntu (`ssh root@IP-VPS-ANDA`), lalu instal Docker, Nginx, & Certbot:
```bash
apt update && apt upgrade -y
apt install -y docker.io docker-compose-v2 nginx certbot python3-certbot-nginx git
systemctl enable --now docker
```

Clone repo GitHub Anda ke `/var/www/helvix` dan buat file `.env` produksi:
```bash
mkdir -p /var/www/helvix
git clone https://github.com/USERNAME_GITHUB_ANDA/helvix-pos.git /var/www/helvix
cd /var/www/helvix

cat << 'EOF' > .env
POSTGRES_PASSWORD=PasswordPostgresKuatAnda123!
NEXT_PUBLIC_APP_URL=https://domainanda.com
AUTH_SECRET=GantiDenganStringAcakMinimal32KarakterUntukProduksi
EOF
```

*(Untuk repo GitHub Private, buat Deploy Key SSH di VPS lewat `ssh-keygen -t ed25519` dan tambahkan `.pub`-nya ke **GitHub Repo → Settings → Deploy keys**.)*

### 2. Jalankan Docker & Seed Database Awal
```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec web npm run db:seed
```

### 3. Pasang Domain & HTTPS (Nginx + Certbot)
Buat `/etc/nginx/sites-available/helvix`:
```nginx
server {
    server_name domainanda.com www.domainanda.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Aktifkan SSL:
```bash
ln -s /etc/nginx/sites-available/helvix /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d domainanda.com -d www.domainanda.com
```

### 4. Auto-Deploy Setiap `git push origin main` (Opsional via GitHub Actions)
Di GitHub Repository → **Settings → Secrets and variables → Actions**:
- Tambahkan **Repository Secrets**:
  - `VPS_HOST` = IP publik VPS Hostinger
  - `VPS_USER` = `root` (atau user SSH Anda)
  - `VPS_SSH_KEY` = isi private key SSH untuk login ke VPS
- Tambahkan **Repository Variable**:
  - `ENABLE_HOSTINGER_VPS_DEPLOY` = `true`

Sekarang setiap kali Anda mengubah kode di PC dan `git push origin main`, `.github/workflows/deploy-hostinger.yml` otomatis mengetes kode lalu memperbarui VPS Hostinger!

---

## Opsi B: Dari GitHub ke Hostinger hPanel *Node.js Web App* + Supabase

Jika memakai paket Hostinger dengan menu **Websites → Node.js Web App**:

1. **Buat PostgreSQL di Supabase** (`supabase.com`), lalu salin **Connection String (PostgreSQL URI / Session Pooler)**.
2. **Hubungkan GitHub di hPanel:**
   - Buka menu **Node.js Web App** → pilih **Connect GitHub** → pilih repository `helvix-pos` branch `main`.
   - Pilih runtime **Node.js 22 LTS** (wajib untuk `prisma/seed.mts` & Next.js 16).
3. **Isi Environment Variables di hPanel:**
   - `DATABASE_URL` = URI PostgreSQL dari Supabase
   - `NEXT_PUBLIC_APP_URL` = `https://domainanda.com`
   - `AUTH_SECRET` = string acak minimal 32 karakter
   - `NODE_ENV` = `production`
4. **Atur Command di hPanel:**
   - **Install command:** `npm ci` (otomatis menjalankan `prisma generate` via `postinstall`)
   - **Build command:** `npm run db:deploy && npm run build`
   - **Start command:** `npm run start`
5. **Jalankan Seed Pertama Kali** (dari PC lokal sementara mengarahkan `DATABASE_URL` ke Supabase, atau lewat terminal SSH hPanel):
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
6. Pastikan **Force HTTPS** aktif di hPanel Hostinger.

---

## Checklist Pasca-Deploy

1. Buka `https://domainanda.com` → pastikan pop-up **Install Aplikasi HELVIX** muncul dan gembok HTTPS aktif.
2. Login lewat `/login` dan segera perbarui password default:
   - **Admin Utama:** `087722535322` / `helvix123`
   - **Karyawan Beo:** `089503936755` / `karyawan123`
   - **Karyawan Zefanya:** `082393215711` / `karyawan123`
   - **Member Bima:** `081234567890` / `member123`
