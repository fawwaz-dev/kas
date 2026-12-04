# KasFlow Kelas

Aplikasi pencatatan kas kelas transparan berbasis **Next.js 16 + Tailwind CSS + Supabase** sebagai pengganti Google Form untuk upload bukti pembayaran, pelacakan ceklis iuran rutin per periode, serta alur pengajuan pengeluaran lengkap dengan nota belanja asli.

## Fitur Utama

1. **Buku Besar Kas Transparan (`/`)**
   - Saldo kas tersedia secara real-time, total kas masuk, total kas keluar, dan nominal dana cair yang sedang menunggu nota belanja.
   - Setiap baris mutasi dilengkapi pratinjau **Bukti Bayar** atau **Nota Belanja** serta tombol unduh laporan CSV.
2. **Ceklis Kas Rutin per Periode (`/iuran`)**
   - Matriks status pembayaran seluruh anggota kelas (`Lunas`, `Menunggu Verifikasi`, `Belum Bayar`) untuk setiap periode mingguan, bulanan, maupun event kelas.
3. **Upload Bukti Pembayaran — Pengganti Google Form (`/bayar`)**
   - Menampilkan nomor rekening / e-wallet kelas (1-klik salin) dan gambar QRIS kelas.
   - Pilih periode kas (nominal terisi otomatis) atau pemasukan lain (donasi, sisa dana acara), unggah foto bukti, dan pantau status verifikasinya.
4. **Pengajuan Dana & Wajib Upload Nota (`/pengajuan`)**
   - Alur transparan 4 tahap: **Diajukan Anggota &rarr; Disetujui Bendahara &rarr; Wajib Upload Foto Nota/Struk &rarr; Tercatat ke Buku Kas**.
5. **Panel Bendahara (`/admin`)**
   - Verifikasi bukti kas masuk, persetujuan pengajuan & konfirmasi nota belanja, pencatatan belanja langsung, pembukaan/penutupan periode kas, pengaturan rekening/QRIS, dan manajemen peran anggota.

## Cara Setup Supabase (3 Langkah)

1. **Siapkan `.env.local`** di root project (lihat `.env.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
   ```
2. **Jalankan SQL Migration**:
   - Buka **Supabase Dashboard &rarr; SQL Editor**.
   - Salin seluruh isi file [`supabase/migrations/20261204_kasflow_complete_schema.sql`](./supabase/migrations/20261204_kasflow_complete_schema.sql) dan klik **Run**.
   - Script ini otomatis menyiapkan seluruh tabel, Row Level Security (RLS), trigger pencatatan mutasi otomatis, serta Storage bucket publik `kas-proofs`.
3. **Jalankan Aplikasi & Daftar Akun Pertama**:
   ```bash
   pnpm dev
   ```
   - *(Tips)* Pada **Supabase &rarr; Authentication &rarr; Providers &rarr; Email**, Anda dapat menonaktifkan **Confirm email** agar anggota kelas bisa langsung masuk setelah mendaftar.
   - **Pendaftar pertama** di aplikasi otomatis ditetapkan sebagai **Bendahara (`admin`)**. Pendaftar berikutnya otomatis menjadi **Anggota (`member`)**.
