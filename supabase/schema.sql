-- Skyear 2026 — Supabase Schema & RPC Functions
-- Jalankan file ini di Supabase SQL Editor untuk mengaktifkan Wish Wall live.

create extension if not exists pgcrypto;

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 6 and 140),
  x_pos real not null check (x_pos between 0.08 and 0.92),
  y_pos real not null check (y_pos between 0.12 and 0.82),
  like_count integer not null default 1 check (like_count >= 0),
  report_count integer not null default 0 check (report_count >= 0),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.wish_reports (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  reason text not null default 'tidak-pantas',
  created_at timestamptz not null default now()
);

-- Indeks untuk query cepat berdasarkan waktu dan status visibilitas
create index if not exists idx_wishes_visible_created
  on public.wishes (is_hidden, created_at desc);

-- Aktifkan Row Level Security (RLS)
alter table public.wishes enable row level security;
alter table public.wish_reports enable row level security;

-- Hanya harapan yang tidak disembunyikan yang bisa dibaca publik
drop policy if exists "Public can read visible wishes" on public.wishes;
create policy "Public can read visible wishes"
  on public.wishes for select
  using (is_hidden = false);

-- Publik bisa menambahkan harapan baru dengan validasi dasar
drop policy if exists "Public can insert wishes" on public.wishes;
create policy "Public can insert wishes"
  on public.wishes for insert
  with check (
    is_hidden = false
    and report_count = 0
    and like_count = 1
    and x_pos between 0.08 and 0.92
    and y_pos between 0.12 and 0.82
    and char_length(message) between 6 and 140
  );

-- RPC: Tambah Aamiin / like secara atomik
create or replace function public.increment_wish_like(target_wish_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.wishes
  set like_count = like_count + 1
  where id = target_wish_id and is_hidden = false
  returning like_count into new_count;

  return new_count;
end;
$$;

-- RPC: Laporkan harapan (auto-hide jika report_count >= 3)
create or replace function public.report_wish(
  target_wish_id uuid,
  report_reason text default 'tidak-pantas'
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  now_hidden boolean;
begin
  insert into public.wish_reports (wish_id, reason)
  values (target_wish_id, coalesce(nullif(trim(report_reason), ''), 'tidak-pantas'));

  update public.wishes
  set
    report_count = report_count + 1,
    is_hidden = (report_count + 1 >= 3)
  where id = target_wish_id
  returning is_hidden into now_hidden;

  return coalesce(now_hidden, false);
end;
$$;

grant execute on function public.increment_wish_like(uuid) to anon, authenticated;
grant execute on function public.report_wish(uuid, text) to anon, authenticated;
