-- Skema PostgreSQL & kebijakan RLS Supabase untuk Helvix POS & Order Tracker
-- Dapat digunakan apabila aplikasi dideploy ke PostgreSQL / Supabase.

create extension if not exists "pgcrypto";

create table if not exists public.services (
  id text primary key,
  category text not null,
  name text not null,
  price integer not null check (price >= 0),
  unit text not null,
  sort_order integer not null,
  is_active boolean not null default true
);

create table if not exists public.orders (
  id text primary key,
  invoice_no text not null unique,
  track_token text not null unique,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  est_done_at timestamptz,
  rack_code text,
  total integer not null check (total >= 0),
  paid_amount integer not null default 0 check (paid_amount >= 0),
  payment_status text not null check (payment_status in ('lunas', 'dp', 'bayar_saat_ambil')),
  status text not null default 'diterima' check (status in ('diterima', 'dicuci', 'finishing', 'siap_diambil', 'diambil')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  service_id text not null references public.services(id),
  service_name text not null,
  unit_price integer not null check (unit_price >= 0),
  qty integer not null check (qty > 0),
  subtotal integer not null check (subtotal >= 0),
  item_note text
);

create table if not exists public.status_logs (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  status text not null check (status in ('diterima', 'dicuci', 'finishing', 'siap_diambil', 'diambil')),
  changed_at timestamptz not null default now()
);

create table if not exists public.payments (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  amount integer not null check (amount > 0),
  method text not null check (method in ('tunai', 'qris', 'transfer')),
  paid_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_status_logs_order_changed on public.status_logs(order_id, changed_at);
create index if not exists idx_payments_paid_at on public.payments(paid_at);

-- Aktifkan Row Level Security (RLS)
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.status_logs enable row level security;
alter table public.payments enable row level security;

-- Katalog layanan dapat dibaca publik (read-only)
create policy "services_public_read" on public.services
  for select using (is_active = true);

-- Contoh fungsi RPC aman untuk tracking publik berbasis token tanpa mengekspos customer_phone atau daftar order
create or replace function public.get_public_order_by_token(p_token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'invoice_no', o.invoice_no,
    'customer_name', o.customer_name,
    'notes', o.notes,
    'est_done_at', o.est_done_at,
    'total', o.total,
    'paid_amount', o.paid_amount,
    'payment_status', o.payment_status,
    'status', o.status,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'service_name', oi.service_name,
        'unit_price', oi.unit_price,
        'qty', oi.qty,
        'subtotal', oi.subtotal,
        'item_note', oi.item_note
      ))
      from public.order_items oi where oi.order_id = o.id
    ), '[]'::jsonb),
    'status_logs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'status', sl.status,
        'changed_at', sl.changed_at
      ) order by sl.changed_at asc)
      from public.status_logs sl where sl.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.track_token = p_token
  limit 1;
$$;
