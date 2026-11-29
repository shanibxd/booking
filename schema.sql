
-- =====================================================
-- LUMIERE HOUSE - PRODUCTION DATABASE FOUNDATION
-- PostgreSQL / Supabase
-- Run once in a NEW, EMPTY Supabase project.
-- =====================================================

begin;

create extension if not exists "pgcrypto";

-- 1. ENUM TYPES

create type staff_role as enum (
  'admin', 'manager', 'kitchen', 'waiter', 'cashier'
);

create type order_status as enum (
  'received', 'confirmed', 'preparing',
  'ready', 'served', 'cancelled'
);

create type payment_status as enum (
  'pending', 'authorized', 'paid', 'failed', 'refunded'
);

-- 2. RESTAURANTS

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  currency text not null default 'INR',
  created_at timestamptz not null default now()
);

-- 3. STAFF

create table staff_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  full_name text not null,
  role staff_role not null default 'waiter',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. RESTAURANT TABLES

create table restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  table_number text not null,
  zone text,
  qr_secret text not null default encode(gen_random_bytes(18), 'hex'),
  active boolean not null default true,
  unique (restaurant_id, table_number),
  unique (id, restaurant_id)
);

-- 5. MENU CATEGORIES

create table menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

-- 6. MENU ITEMS

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  category_id uuid references menu_categories(id) on delete set null,
  name text not null,
  description text not null default '',
  ingredients text[] not null default '{}',
  dietary_labels text[] not null default '{}',
  image_url text,
  price_minor int not null check (price_minor >= 0),
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. DINING SESSIONS

create table dining_sessions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  table_id uuid not null,
  session_token_hash text not null unique,
  status text not null default 'open'
    check (status in ('open', 'closed')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,

  unique (id, restaurant_id),

  foreign key (table_id, restaurant_id)
    references restaurant_tables(id, restaurant_id)
);

-- Only one active dining session per table.
create unique index one_open_session_per_table
on dining_sessions(table_id)
where status = 'open';

-- 8. ORDERS

create table orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  session_id uuid not null,
  order_number text not null,
  status order_status not null default 'received',
  subtotal_minor int not null default 0,
  discount_minor int not null default 0,
  tax_minor int not null default 0,
  tip_minor int not null default 0,
  total_minor int not null default 0,
  special_instructions text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (restaurant_id, idempotency_key),

  foreign key (session_id, restaurant_id)
    references dining_sessions(id, restaurant_id)
);

-- 9. ORDER ITEMS

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid not null references menu_items(id),
  item_name_snapshot text not null,
  unit_price_minor int not null,
  quantity int not null check (quantity > 0),
  customization jsonb not null default '{}',
  special_instructions text
);

-- 10. PAYMENTS

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null
    check (provider in ('razorpay', 'stripe', 'cash')),
  provider_order_id text,
  provider_payment_id text,
  status payment_status not null default 'pending',
  amount_minor int not null check (amount_minor >= 0),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 11. WAITER REQUESTS

create table waiter_requests (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  session_id uuid not null references dining_sessions(id),
  request_type text not null,
  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'complete', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 12. REVIEWS

create table reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  order_id uuid references orders(id),
  food_score int check (food_score between 1 and 5),
  service_score int check (service_score between 1 and 5),
  overall_score int check (overall_score between 1 and 5),
  note text,
  created_at timestamptz not null default now()
);

-- 13. AUDIT LOG

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  actor_id uuid,
  actor_role text not null,
  action text not null,
  target text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- =====================================================
-- 13. PERFORMANCE INDEXES
-- =====================================================

create index idx_staff_restaurant
on staff_profiles(restaurant_id, role);

create index idx_tables_restaurant
on restaurant_tables(restaurant_id);

create index idx_menu_restaurant
on menu_items(restaurant_id, available);

create index idx_categories_restaurant
on menu_categories(restaurant_id);

create index idx_sessions_restaurant
on dining_sessions(restaurant_id, status);

create index idx_orders_session
on orders(session_id, created_at);

create index idx_orders_restaurant
on orders(restaurant_id, status, created_at);

create index idx_order_items_order
on order_items(order_id);

create index idx_payments_order
on payments(order_id);

create index idx_waiter_requests_restaurant
on waiter_requests(restaurant_id, status);

create index idx_reviews_restaurant
on reviews(restaurant_id);

create index idx_audit_restaurant_created
on audit_logs(restaurant_id, created_at desc);

-- =====================================================
-- 14. STAFF SECURITY HELPERS
-- =====================================================

create or replace function public.current_restaurant_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select restaurant_id
  from public.staff_profiles
  where id = (select auth.uid())
    and active = true
  limit 1;
$$;

create or replace function public.current_staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.staff_profiles
  where id = (select auth.uid())
    and active = true
  limit 1;
$$;

revoke all on function public.current_restaurant_id() from public;
revoke all on function public.current_staff_role() from public;

grant execute on function public.current_restaurant_id()
to authenticated;

grant execute on function public.current_staff_role()
to authenticated;

-- =====================================================
-- 15. ENABLE RLS ON EVERY TABLE
-- =====================================================

alter table restaurants enable row level security;
alter table staff_profiles enable row level security;
alter table restaurant_tables enable row level security;
alter table menu_categories enable row level security;
alter table menu_items enable row level security;
alter table dining_sessions enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table waiter_requests enable row level security;
alter table reviews enable row level security;
alter table audit_logs enable row level security;

-- =====================================================
-- 16. RESTAURANT POLICIES
-- =====================================================

create policy "public can read restaurant listing"
on restaurants for select
to anon, authenticated
using (true);

create policy "staff can read own restaurant"
on restaurants for select
to authenticated
using (id = public.current_restaurant_id());

-- =====================================================
-- 17. STAFF POLICIES
-- =====================================================

create policy "staff can read own profile"
on staff_profiles for select
to authenticated
using (
  id = (select auth.uid())
  or (
    restaurant_id = public.current_restaurant_id()
    and public.current_staff_role() in ('manager', 'admin')
  )
);

create policy "admins can manage staff"
on staff_profiles for all
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() = 'admin'
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() = 'admin'
);

-- =====================================================
-- 18. TABLE POLICIES
-- =====================================================

create policy "staff can read restaurant tables"
on restaurant_tables for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "admins can manage tables"
on restaurant_tables for all
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
);

-- =====================================================
-- 19. MENU POLICIES
-- =====================================================

create policy "public can read available menu"
on menu_items for select
to anon, authenticated
using (available = true);

create policy "staff can read restaurant menu"
on menu_items for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "admins can manage menu"
on menu_items for all
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
);

create policy "public can read menu categories"
on menu_categories for select
to anon, authenticated
using (
  exists (
    select 1 from public.menu_items mi
    where mi.category_id = menu_categories.id
      and mi.available = true
  )
);

create policy "staff can read own categories"
on menu_categories for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "admins can manage categories"
on menu_categories for all
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('admin', 'manager')
);

-- =====================================================
-- 20. DINING SESSION POLICIES
-- Guest session creation and access must go through
-- secured server-side API routes.
-- =====================================================

create policy "staff can read dining sessions"
on dining_sessions for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

-- =====================================================
-- 21. ORDER POLICIES
-- =====================================================

create policy "staff can read restaurant orders"
on orders for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "authorized staff can update orders"
on orders for update
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in (
    'waiter', 'kitchen', 'manager', 'admin'
  )
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in (
    'waiter', 'kitchen', 'manager', 'admin'
  )
);

create policy "staff can read order items"
on order_items for select
to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and o.restaurant_id = public.current_restaurant_id()
  )
);

-- =====================================================
-- 22. PAYMENT POLICIES
-- =====================================================

create policy "cashier and management can read payments"
on payments for select
to authenticated
using (
  public.current_staff_role() in ('cashier', 'manager', 'admin')
  and exists (
    select 1 from public.orders o
    where o.id = payments.order_id
      and o.restaurant_id = public.current_restaurant_id()
  )
);

-- No browser-side payment insertion or modification.
-- Payment processing must use secure server routes.

-- =====================================================
-- 23. WAITER REQUEST POLICIES
-- =====================================================

create policy "staff can read waiter requests"
on waiter_requests for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "authorized staff can update waiter requests"
on waiter_requests for update
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('waiter', 'manager', 'admin')
)
with check (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('waiter', 'manager', 'admin')
);

-- =====================================================
-- 24. REVIEW POLICIES
-- =====================================================

create policy "staff can read restaurant reviews"
on reviews for select
to authenticated
using (restaurant_id = public.current_restaurant_id());

create policy "managers can read audit logs"
on audit_logs for select
to authenticated
using (
  restaurant_id = public.current_restaurant_id()
  and public.current_staff_role() in ('manager', 'admin')
);

-- Guest review submission must use a validated server route.

-- Protect self-access changes even through direct authenticated Supabase requests.
create or replace function public.prevent_own_access_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() = old.id and (
    new.id is distinct from old.id
    or new.restaurant_id is distinct from old.restaurant_id
    or new.role is distinct from old.role
    or new.active is distinct from old.active
  ) then
    raise exception 'You cannot change your own access';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_own_access_change on public.staff_profiles;
create trigger prevent_own_access_change
before update on public.staff_profiles
for each row execute function public.prevent_own_access_change();

commit;

-- =====================================================
-- DATABASE FOUNDATION COMPLETED
-- =====================================================

-- =====================================================
-- 25. INITIAL RESTAURANT SEED DATA
-- =====================================================
-- Safe to run after the schema above. QR secrets are generated by Postgres
-- and are returned only to the protected admin table endpoint.

begin;

insert into restaurants (id, name, slug, currency)
values ('fd01f016-eaac-42c4-81fa-fcc082d7bcee', 'Lumière House', 'lumiere-house', 'INR')
on conflict (id) do update set name = excluded.name, slug = excluded.slug;

create unique index if not exists menu_categories_restaurant_name_key
on menu_categories(restaurant_id, name);

insert into menu_categories (restaurant_id, name, sort_order)
select 'fd01f016-eaac-42c4-81fa-fcc082d7bcee', category, sort_order
from (values
  ('Starters', 1), ('Main Course', 2), ('Desserts', 3), ('Beverages', 4), ('Special Offers', 5)
) as seed(category, sort_order)
where not exists (
  select 1 from menu_categories existing
  where existing.restaurant_id = 'fd01f016-eaac-42c4-81fa-fcc082d7bcee'
    and existing.name = seed.category
);

insert into restaurant_tables (restaurant_id, table_number, zone)
select 'fd01f016-eaac-42c4-81fa-fcc082d7bcee', table_number, zone
from (values
  ('T-01', 'Main room'), ('T-02', 'Main room'), ('T-03', 'Main room'), ('T-04', 'Main room'),
  ('T-05', 'Terrace'), ('T-06', 'Terrace'), ('T-07', 'Terrace'), ('T-08', 'Terrace')
) as seed(table_number, zone)
where not exists (
  select 1 from restaurant_tables existing
  where existing.restaurant_id = 'fd01f016-eaac-42c4-81fa-fcc082d7bcee'
    and existing.table_number = seed.table_number
);

insert into menu_items (restaurant_id, category_id, name, description, dietary_labels, image_url, price_minor)
select 'fd01f016-eaac-42c4-81fa-fcc082d7bcee', c.id, seed.name, seed.description, seed.labels, seed.image_url, seed.price_minor
from (values
  ('Starters', 'Heirloom Tomato', 'Stracciatella, basil oil, aged balsamic, toasted sourdough.', array['Vegetarian','Gluten-aware']::text[], 'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=85', 42000),
  ('Starters', 'Cured Salmon', 'Citrus crème fraîche, fennel pollen, rye tuile, dill.', array['Chef''s pick','Pescatarian']::text[], 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=85', 68000),
  ('Starters', 'Wild Mushroom', 'Forest mushrooms, smoked potato, truffle jus, chive.', array['Vegetarian','Vegan option']::text[], 'https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?auto=format&fit=crop&w=900&q=85', 56000),
  ('Main Course', 'Charred Sea Bass', 'Saffron beurre blanc, baby leeks, preserved lemon, herbs.', array['Pescatarian','Signature']::text[], 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85', 124000),
  ('Main Course', 'Black Garlic Chicken', 'Jus gras, confit potato, baby carrots, tarragon.', array['Gluten-aware','House favourite']::text[], 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=85', 108000),
  ('Main Course', 'Truffle Tagliolini', 'Hand-cut pasta, parmesan fondue, black truffle, parsley.', array['Vegetarian','Contains dairy']::text[], 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=85', 98000),
  ('Desserts', 'Pear & Tonka', 'Poached pear, tonka sabayon, almond crumble, vanilla gelato.', array['Vegetarian','Sweet']::text[], 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=900&q=85', 52000),
  ('Desserts', 'Dark Chocolate', '70% cacao crémeux, salted caramel, cocoa nib tuile.', array['Vegetarian','Signature']::text[], 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=85', 54000),
  ('Beverages', 'Citrus Spritz', 'Blood orange, elderflower, tonic, rosemary, zero proof.', array['Zero proof','Refreshing']::text[], 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85', 34000)
) as seed(category, name, description, labels, image_url, price_minor)
join menu_categories c on c.restaurant_id = 'fd01f016-eaac-42c4-81fa-fcc082d7bcee' and c.name = seed.category
where not exists (
  select 1 from menu_items existing
  where existing.restaurant_id = 'fd01f016-eaac-42c4-81fa-fcc082d7bcee'
    and existing.name = seed.name
);

commit;
