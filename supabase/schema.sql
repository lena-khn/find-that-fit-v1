-- FindThatFit foundation schema.
-- Run this once in the Supabase SQL editor. It is safe to run again.
-- Then copy the project URL and anon key into .env (see .env.example).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  username text,
  email text,
  avatar_url text,
  avatar_index integer not null default 0,
  region text not null default 'United States',
  currency_code text not null default 'USD',
  currency_symbol text not null default '$',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_period text check (plan_period in ('monthly', 'yearly')),
  push_enabled boolean not null default true,
  language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username))
  where username is not null and length(trim(username)) > 0;

-- ---------------------------------------------------------------------------
-- collections
-- ---------------------------------------------------------------------------

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists collections_user_id_idx on public.collections (user_id);

-- ---------------------------------------------------------------------------
-- saved items (collection_id null = the Saved items board)
-- ---------------------------------------------------------------------------

create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  collection_id uuid references public.collections (id) on delete cascade,
  product_id text not null,
  product jsonb not null default '{}'::jsonb,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists saved_items_user_product_idx
  on public.saved_items (user_id, product_id);

create index if not exists saved_items_collection_id_idx on public.saved_items (collection_id);

-- ---------------------------------------------------------------------------
-- search history
-- ---------------------------------------------------------------------------

create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  result_count integer not null default 0,
  kind text,
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists search_history_user_created_idx
  on public.search_history (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- notes (also copied onto saved_items.note when that row exists)
-- ---------------------------------------------------------------------------

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists collections_touch on public.collections;
create trigger collections_touch before update on public.collections
for each row execute function public.touch_updated_at();

drop trigger if exists saved_items_touch on public.saved_items;
create trigger saved_items_touch before update on public.saved_items
for each row execute function public.touch_updated_at();

drop trigger if exists notes_touch on public.notes;
create trigger notes_touch before update on public.notes
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- profile row on signup
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  suffix integer := 0;
  display_name text;
begin
  display_name := coalesce(new.raw_user_meta_data->>'name', '');
  base := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'username', display_name, 'member')), '[^a-z0-9]', '', 'g');
  base := left(base, 16);
  if length(base) < 3 then
    base := 'member';
  end if;
  candidate := base;
  while exists (select 1 from public.profiles where lower(username) = candidate) loop
    suffix := suffix + 1;
    candidate := left(base, 12) || suffix::text;
  end loop;

  insert into public.profiles (id, name, username, email)
  values (new.id, display_name, candidate, new.email)
  on conflict (id) do update
    set name = excluded.name,
        email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- free plan: 2 collections
-- ---------------------------------------------------------------------------

create or replace function public.enforce_collection_limit()
returns trigger
language plpgsql
as $$
declare
  current_plan text;
  total integer;
begin
  select plan into current_plan from public.profiles where id = new.user_id;
  if current_plan = 'pro' then
    return new;
  end if;
  select count(*) into total from public.collections where user_id = new.user_id;
  if total >= 2 then
    raise exception 'collection_limit';
  end if;
  return new;
end;
$$;

drop trigger if exists collections_limit on public.collections;
create trigger collections_limit
  before insert on public.collections
  for each row execute function public.enforce_collection_limit();

-- ---------------------------------------------------------------------------
-- free plan: 5 searches per UTC day. Pro is not limited.
-- The count is today's search_history rows. A failed detection does not insert one.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_search_limit()
returns trigger
language plpgsql
as $$
declare
  current_plan text;
  total integer;
begin
  select plan into current_plan from public.profiles where id = new.user_id;
  if current_plan = 'pro' then
    return new;
  end if;
  select count(*) into total
    from public.search_history
    where user_id = new.user_id
      and created_at >= date_trunc('day', timezone('utc', now()));
  if total >= 5 then
    raise exception 'search_limit';
  end if;
  return new;
end;
$$;

drop trigger if exists search_history_limit on public.search_history;
create trigger search_history_limit
  before insert on public.search_history
  for each row execute function public.enforce_search_limit();

-- ---------------------------------------------------------------------------
-- row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.saved_items enable row level security;
alter table public.search_history enable row level security;
alter table public.notes enable row level security;

drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists collections_own on public.collections;
create policy collections_own on public.collections
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists saved_items_own on public.saved_items;
create policy saved_items_own on public.saved_items
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists search_history_own on public.search_history;
create policy search_history_own on public.search_history
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists notes_own on public.notes;
create policy notes_own on public.notes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.collections to authenticated;
grant select, insert, update, delete on public.saved_items to authenticated;
grant select, insert, update, delete on public.search_history to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
