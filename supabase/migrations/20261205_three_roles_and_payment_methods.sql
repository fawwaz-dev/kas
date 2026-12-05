-- ============================================================================
-- MIGRASI 3 ROLE (admin, bendahara, member) & METODE PEMBAYARAN DINAMIS
-- Jalankan script ini di Supabase SQL Editor
-- ============================================================================

-- 1. Pastikan kolom metode pembayaran tersedia di class_settings
alter table public.class_settings
  add column if not exists enabled_payment_methods text[] not null default array['transfer', 'qris'];

-- 2. Perbarui constraint role pada profiles menjadi 3 role: 'admin', 'bendahara', 'member'
do $$
begin
  alter table public.profiles drop constraint if exists profiles_role_check;
  alter table public.profiles
    add constraint profiles_role_check
    check (role in ('admin', 'bendahara', 'member'));
exception
  when others then null;
end $$;

-- 3. Fungsi cek Super Admin (khusus mengelola Master Anggota)
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 4. Perbarui is_admin() agar mencakup pengurus keuangan ('admin' maupun 'bendahara')
--    sehingga Bendahara tetap dapat memverifikasi kas, pengajuan, periode, dan pengaturan kelas
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'bendahara')
  );
$$;

-- 5. Kebijakan RLS khusus Master Anggota (profiles): HANYA role 'admin' yang boleh mengubah data anggota lain
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Admins can update all profiles" on public.profiles;
drop policy if exists "Super admins can manage all profiles" on public.profiles;

create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "Super admins can manage all profiles" on public.profiles
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());
