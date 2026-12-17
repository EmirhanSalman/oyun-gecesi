-- Oyun Gecesi: Supabase kurulumu (SQL Editor'e yapıştırıp Run)
create table if not exists public.rooms (
  code text primary key,
  state jsonb not null default '{}'::jsonb,
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);
create table if not exists public.players (
  room text not null references public.rooms(code) on delete cascade,
  id text not null,
  name text not null default '',
  data jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now(),
  primary key (room, id)
);

-- Data API erişimi ("otomatik erişim ver" kapalı olsa da çalışsın diye)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.rooms, public.players to anon, authenticated;

-- Arkadaş grubu için açık erişim (giriş yok, oda kodu yeterli)
alter table public.rooms enable row level security;
alter table public.players enable row level security;
drop policy if exists "rooms herkes" on public.rooms;
drop policy if exists "players herkes" on public.players;
create policy "rooms herkes" on public.rooms for all to anon, authenticated using (true) with check (true);
create policy "players herkes" on public.players for all to anon, authenticated using (true) with check (true);

-- Canlı güncellemeler
alter table public.players replica identity full;
alter publication supabase_realtime add table public.rooms, public.players;

-- 2 günden eski odaları her gece sil (isteğe bağlı; pg_cron yoksa bu kısım hata verebilir, sorun değil)
create extension if not exists pg_cron;
select cron.schedule('eski-odalari-sil', '0 4 * * *', $$delete from public.rooms where updated_at < now() - interval '2 days'$$);
