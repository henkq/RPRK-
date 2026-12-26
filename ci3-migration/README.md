# RPRK Monitor — Paket Migrasi CodeIgniter 3 & MySQL

Paket ini berisi implementasi penuh **RPRK Monitor (Dashboard Monitoring & Pelaporan Risiko)** menggunakan **CodeIgniter 3 (PHP MVC)** dan database **MySQL / MariaDB** (`mysqli`).

## Prasyarat Sistem
- PHP **7.4 – 8.1** (ekstensi `mysqli`, `mbstring`, `json`, `intl` aktif)
- MySQL **5.7+** atau MariaDB **10.3+**
- Apache dengan `mod_rewrite` aktif (XAMPP / Laragon / LAMP / cPanel)
- CodeIgniter **3.1.13** (`system/` & `index.php` resmi dari https://codeigniter.com/download)
- *(Opsional)* Composer untuk ekspor `.xlsx` & `.pdf` native (`phpoffice/phpspreadsheet`, `dompdf/dompdf`). Tanpa Composer, aplikasi otomatis menyediakan fallback ekspor CSV (UTF-8 BOM, siap buka di Excel) dan cetak PDF lanskap lewat browser.

## Langkah Instalasi

1. **Unduh CodeIgniter 3.1.13** lalu ekstrak folder `system/` dan file `index.php` ke dalam direktori proyek Anda (mis. `htdocs/rprk-monitor/`).
2. **Salin seluruh isi paket `ci3-migration/`** ke dalam direktori yang sama (timpa `application/config/database.php` dan `application/config/routes.php`).
3. **Buat & Impor Database MySQL**:
   ```sql
   CREATE DATABASE rprk_monitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   Impor file `database/rprk_monitor_mysql.sql` melalui phpMyAdmin atau CLI:
   ```bash
   mysql -u root -p rprk_monitor < database/rprk_monitor_mysql.sql
   ```
   Script ini membuat 6 tabel (`users`, `risk_matrix_ref`, `rprk_records`, `rprk_mitigasi_items`, `activity_logs`, `export_history`), matriks heatmap 5×5 KBUMN PER-2/MBU/03/2023 (25 sel), 4 akun pengguna awal, dan **23 data awal RPRK** dari `RPRK_5dfbeb81.csv`.
4. **Konfigurasi `application/config/config.php` (bawaan CI3)**:
   ```php
   $config['base_url']          = 'http://localhost/rprk-monitor/';
   $config['index_page']        = '';
   $config['encryption_key']    = 'GANTI_DENGAN_KUNCI_ACAK_32_KARAKTER';
   $config['csrf_protection']   = TRUE;
   $config['csrf_token_name']   = 'rprk_csrf_token';
   $config['csrf_cookie_name']  = 'rprk_csrf_cookie';
   $config['csrf_expire']       = 7200;
   ```
5. **Konfigurasi `application/config/autoload.php`**:
   ```php
   $autoload['libraries'] = array('database', 'session');
   $autoload['helper']    = array('url', 'form', 'security', 'risk_matrix');
   ```
6. **Konfigurasi Koneksi Database (`application/config/database.php`)**:
   Sesuaikan `hostname`, `username`, `password`, dan `database` (atau gunakan environment variable `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`).
7. *(Opsional)* **Instal pustaka ekspor native via Composer**:
   ```bash
   composer require phpoffice/phpspreadsheet dompdf/dompdf
   ```
   Aktifkan `$config['composer_autoload'] = TRUE;` di `application/config/config.php`.

## Akun Login Bawaan (Password Awal: `password`)
> **Penting:** Segera ganti password seluruh akun di lingkungan produksi!

| Email | Peran | Hak Akses |
|---|---|---|
| `gilang.permana@rprk.co.id` | Administrator | Akses penuh + Manajemen Pengguna + Hapus Data |
| `bayu.yudhistira@rprk.co.id` | Reviewer RQM | Tambah, Ubah, Status, Lampiran Mitigasi, Ekspor |
| `viona.tpd@rprk.co.id` | Koordinator Lini Pertama | Tambah permohonan baru & Ekspor |
| `hengky.aq@gmail.com` | Eksekutif | Lihat Dashboard, Analitik, Data & Ekspor |

## Fitur Utama yang Dimigrasikan
- **Dashboard & Analitik Interaktif** (KPI, grafik bulanan & unit Chart.js, aktivitas terbaru)
- **CRUD Data RPRK** lengkap dengan pencarian, filter status/unit/PIC, pengurutan, tautan dokumen aman (`http://`/`https://`), dan ubah status cepat
- **Form Input RPRK** dengan Poin 1 (Risiko Sebelum Mitigasi + Heatmap 5×5) & Poin 3 (Risiko Setelah Mitigasi + Heatmap 5×5), tanpa Poin 5
- **Tab Lampiran Mitigasi** terpisah (matriks 18 kolom Inherent & Residual, `ON DELETE CASCADE`)
- **Ekspor Laporan** CSV, Excel (`.xlsx`), dan PDF lanskap dengan halaman Lampiran Matriks Risiko
- **Manajemen Pengguna (RBAC)** khusus Administrator dengan hashing `PASSWORD_BCRYPT`
