-- 1. Profiles Table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  role text check (role in ('admin', 'member')) default 'member',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Income Submissions (Pencatatan Kas Masuk)
create table public.income_submissions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  amount numeric not null check (amount > 0),
  proof_url text not null,
  status text check (status in ('pending', 'approved', 'rejected')) default 'pending',
  verified_at timestamp with time zone,
  verified_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Expense Requests (Pengajuan Pengeluaran)
create table public.expense_requests (
  id uuid default gen_random_uuid() primary key,
  requested_by uuid references public.profiles(id) not null,
  amount numeric not null check (amount > 0),
  description text not null,
  category text,
  status text check (status in ('pending', 'approved', 'completed', 'rejected')) default 'pending',
  approved_at timestamp with time zone,
  approved_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Transactions (Source of Truth)
create table public.transactions (
  id uuid default gen_random_uuid() primary key,
  amount numeric not null,
  type text check (type in ('income', 'expense')) not null,
  description text not null,
  reference_id uuid, -- reference to income_submissions or expense_requests
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.income_submissions enable row level security;
alter table public.expense_requests enable row level security;
alter table public.transactions enable row level security;

-- Policies for Profiles
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Admins can view all profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Policies for Income Submissions
create policy "Users can view their own submissions" on public.income_submissions
  for select using (auth.uid() = user_id);

create policy "Admins can view and update all submissions" on public.income_submissions
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Policies for Expense Requests
create policy "Users can view all expense requests" on public.expense_requests
  for select using (true);

create policy "Admins can manage all expense requests" on public.expense_requests
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Policies for Transactions
create policy "Everyone can view transactions" on public.transactions
  for select using (true);

create policy "Only system/admin can insert transactions" on public.transactions
  for insert with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
