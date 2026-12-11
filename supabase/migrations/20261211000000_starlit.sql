-- ════════════════════════════════════════════════════════════════════
-- Starlit — personalised love-story gift sites
-- Same rules as the rest of the schema: RLS on, no anon policies, all
-- access goes through server code using the service role.
-- ════════════════════════════════════════════════════════════════════

create table public.gift_orders (
  id           uuid primary key default gen_random_uuid(),
  ref_code     text not null unique,
  draft_id     uuid not null unique,
  status       public.customer_status not null default 'awaiting_payment',
  buyer_name   text not null check (char_length(buyer_name) between 1 and 80),
  buyer_email  text not null check (char_length(buyer_email) <= 254),
  buyer_phone  text check (char_length(buyer_phone) <= 32),
  -- the gift itself: names, dates, letters, reasons, photo paths...
  data         jsonb not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index gift_orders_status_idx on public.gift_orders (status, created_at desc);

create table public.gift_payments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.gift_orders (id) on delete cascade,
  reference       text not null check (char_length(reference) between 6 and 40),
  screenshot_path text,
  amount          int  not null default 99,
  status          public.payment_status not null default 'pending',
  admin_note      text,
  reviewed_by     uuid references auth.users (id) on delete set null,
  reviewed_at     timestamptz,
  created_at      timestamptz not null default now()
);
create index on public.gift_payments (order_id, created_at desc);
-- one UTR can back only one live claim — across BOTH products
create unique index gift_payment_reference_live_uniq
  on public.gift_payments (upper(reference)) where status <> 'rejected';
create unique index gift_payment_one_pending
  on public.gift_payments (order_id) where status = 'pending';

-- published gift pages: `snapshot` holds only what the page shows
create table public.gift_pages (
  order_id     uuid primary key references public.gift_orders (id) on delete cascade,
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_published boolean not null default false,
  snapshot     jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  updated_at   timestamptz not null default now()
);

create trigger gift_orders_touch before update on public.gift_orders
  for each row execute function public.touch_updated_at();
create trigger gift_pages_touch before update on public.gift_pages
  for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['gift_orders','gift_payments','gift_pages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admins full access" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- reuse the ID-XXXXXX generator, but with an "SL-" prefix and its own table
create or replace function public.gen_gift_ref() returns text language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'SL-';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.gift_orders where ref_code = code);
  end loop;
  return code;
end $$;
revoke all on function public.gen_gift_ref() from public, anon, authenticated;
grant execute on function public.gen_gift_ref() to service_role;

create or replace function public.gift_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'orders',    (select count(*) from gift_orders),
    'pending',   (select count(*) from gift_orders where status = 'pending'),
    'approved',  (select count(*) from gift_orders where status = 'approved'),
    'rejected',  (select count(*) from gift_orders where status = 'rejected'),
    'awaiting',  (select count(*) from gift_orders where status = 'awaiting_payment'),
    'published', (select count(*) from gift_pages where is_published),
    'revenue',   (select coalesce(sum(amount), 0) from gift_payments where status = 'approved')
  );
$$;
revoke all on function public.gift_stats() from public, anon, authenticated;
grant execute on function public.gift_stats() to service_role;
