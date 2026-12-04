-- Tambahkan pengaturan ceklis metode pembayaran yang diterima kelas
-- Default hanya 'transfer' dan 'qris' (tanpa tunai, kecuali dicentang Bendahara)
alter table public.class_settings
  add column if not exists enabled_payment_methods text[] not null default array['transfer', 'qris'];
