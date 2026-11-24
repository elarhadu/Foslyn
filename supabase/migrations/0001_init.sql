-- Foslyn inventory: initial schema.
-- Every change in stock is a row in stock_movements; balances are always derived from it.
-- Locations: 'sunda' (not used for balances), 'warehouse', 'van:<salesperson uuid>',
-- 'customer', 'adjustment', 'writeoff'.

create extension if not exists pgcrypto;

-- ───────────── Core ─────────────

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  unit text not null default 'carton',
  pieces_per_unit integer not null default 1 check (pieces_per_unit > 0),
  cost_price numeric(12,2) not null default 0,
  price numeric(12,2) not null default 0,         -- price to salespeople
  retail_price numeric(12,2) not null default 0,  -- in-store price
  reorder_level numeric(12,2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table salespeople (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  van_label text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table settings (
  id integer primary key default 1 check (id = 1),
  monthly_target numeric(14,2) not null default 3000000
);
insert into settings (id) values (1);

-- ───────────── Sunda ─────────────

create table sunda_orders (
  id uuid primary key default gen_random_uuid(),
  sunda_ref text not null unique,
  order_date date not null default current_date,
  amount_paid numeric(14,2) not null default 0,
  status text not null default 'placed' check (status in ('placed','approved','cancelled')),
  note text,
  created_at timestamptz not null default now()
);

create table sunda_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references sunda_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  qty numeric(12,2) not null check (qty > 0),
  unique (order_id, product_id)
);

create table pickups (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references sunda_orders(id),
  waybill_no text,
  pickup_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create table pickup_items (
  id uuid primary key default gen_random_uuid(),
  pickup_id uuid not null references pickups(id) on delete cascade,
  product_id uuid not null references products(id),
  qty_waybill numeric(12,2) not null check (qty_waybill >= 0),
  qty_received numeric(12,2) not null check (qty_received >= 0),
  unique (pickup_id, product_id)
);

-- ───────────── Stock ledger ─────────────

create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  qty numeric(12,2) not null check (qty > 0),
  from_location text not null,
  to_location text not null,
  type text not null check (type in ('pickup','issue','return','instore_sale','bad_goods','count_adjust')),
  salesperson_id uuid references salespeople(id),
  pickup_id uuid references pickups(id),
  sale_id uuid,
  count_id uuid,
  movement_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  check (from_location <> to_location)
);
create index on stock_movements (product_id);
create index on stock_movements (movement_date);
create index on stock_movements (salesperson_id, movement_date);

create table stock_counts (
  id uuid primary key default gen_random_uuid(),
  count_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create table stock_count_lines (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references stock_counts(id) on delete cascade,
  product_id uuid not null references products(id),
  expected numeric(12,2) not null,
  counted numeric(12,2) not null,
  variance numeric(12,2) generated always as (counted - expected) stored
);

-- ───────────── Shop ─────────────

create table instore_sales (
  id uuid primary key default gen_random_uuid(),
  sale_date date not null default current_date,
  customer_name text,
  total numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table instore_sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references instore_sales(id) on delete cascade,
  product_id uuid not null references products(id),
  qty numeric(12,2) not null check (qty > 0),
  unit_price numeric(12,2) not null
);

-- ───────────── Cash ─────────────

create table cash_ups (
  id uuid primary key default gen_random_uuid(),
  salesperson_id uuid not null references salespeople(id),
  cash_date date not null default current_date,
  declared numeric(14,2) not null,
  counted numeric(14,2) not null,
  denominations jsonb not null default '{}',
  difference numeric(14,2) generated always as (counted - declared) stored,
  status text not null default 'open' check (status in ('open','explained','settled')),
  note text,
  created_at timestamptz not null default now(),
  unique (salesperson_id, cash_date)
);

-- ───────────── Views ─────────────

create view v_stock_balance with (security_invoker = true) as
select product_id, location, sum(qty) as qty
from (
  select product_id, to_location as location, qty from stock_movements
  union all
  select product_id, from_location, -qty from stock_movements
) m
where location = 'warehouse' or location like 'van:%'
group by product_id, location;

create view v_sunda_balance with (security_invoker = true) as
select o.id as order_id, o.sunda_ref, oi.product_id,
       oi.qty as ordered,
       coalesce(sum(pi.qty_waybill), 0) as collected,
       oi.qty - coalesce(sum(pi.qty_waybill), 0) as remaining
from sunda_orders o
join sunda_order_items oi on oi.order_id = o.id
left join pickups p on p.order_id = o.id
left join pickup_items pi on pi.pickup_id = p.id and pi.product_id = oi.product_id
where o.status <> 'cancelled'
group by o.id, o.sunda_ref, oi.product_id, oi.qty;

-- ───────────── Atomic operations (called via supabase.rpc) ─────────────

-- items: [{product_id, qty_waybill, qty_received}]
create function create_pickup(p_order_id uuid, p_waybill_no text, p_date date, p_items jsonb)
returns uuid language plpgsql security invoker as $$
declare v_id uuid; i jsonb;
begin
  insert into pickups (order_id, waybill_no, pickup_date)
  values (p_order_id, nullif(p_waybill_no, ''), p_date) returning id into v_id;
  for i in select * from jsonb_array_elements(p_items) loop
    insert into pickup_items (pickup_id, product_id, qty_waybill, qty_received)
    values (v_id, (i->>'product_id')::uuid, (i->>'qty_waybill')::numeric, (i->>'qty_received')::numeric);
    if (i->>'qty_received')::numeric > 0 then
      insert into stock_movements (product_id, qty, from_location, to_location, type, pickup_id, movement_date)
      values ((i->>'product_id')::uuid, (i->>'qty_received')::numeric, 'sunda', 'warehouse', 'pickup', v_id, p_date);
    end if;
  end loop;
  return v_id;
end $$;

-- Issue (warehouse → van) or return (van → warehouse). items: [{product_id, qty}]
create function move_van_stock(p_salesperson_id uuid, p_type text, p_date date, p_items jsonb,
                               p_pickup_id uuid default null)
returns void language plpgsql security invoker as $$
declare i jsonb; v_van text := 'van:' || p_salesperson_id;
begin
  if p_type not in ('issue','return') then raise exception 'bad type %', p_type; end if;
  for i in select * from jsonb_array_elements(p_items) loop
    continue when coalesce((i->>'qty')::numeric, 0) <= 0;
    insert into stock_movements (product_id, qty, from_location, to_location, type, salesperson_id, pickup_id, movement_date)
    values ((i->>'product_id')::uuid, (i->>'qty')::numeric,
            case when p_type = 'issue' then 'warehouse' else v_van end,
            case when p_type = 'issue' then v_van else 'warehouse' end,
            p_type, p_salesperson_id, p_pickup_id, p_date);
  end loop;
end $$;

-- items: [{product_id, qty, unit_price}]
create function record_instore_sale(p_date date, p_customer text, p_items jsonb)
returns uuid language plpgsql security invoker as $$
declare v_id uuid; i jsonb; v_total numeric := 0;
begin
  insert into instore_sales (sale_date, customer_name) values (p_date, nullif(p_customer, ''))
  returning id into v_id;
  for i in select * from jsonb_array_elements(p_items) loop
    insert into instore_sale_items (sale_id, product_id, qty, unit_price)
    values (v_id, (i->>'product_id')::uuid, (i->>'qty')::numeric, (i->>'unit_price')::numeric);
    insert into stock_movements (product_id, qty, from_location, to_location, type, sale_id, movement_date)
    values ((i->>'product_id')::uuid, (i->>'qty')::numeric, 'warehouse', 'customer', 'instore_sale', v_id, p_date);
    v_total := v_total + (i->>'qty')::numeric * (i->>'unit_price')::numeric;
  end loop;
  update instore_sales set total = v_total where id = v_id;
  return v_id;
end $$;

-- Records the physical count and adjusts the warehouse ledger to match it.
-- items: [{product_id, counted}]
create function save_stock_count(p_date date, p_note text, p_items jsonb)
returns uuid language plpgsql security invoker as $$
declare v_id uuid; i jsonb; v_expected numeric; v_counted numeric;
begin
  insert into stock_counts (count_date, note) values (p_date, nullif(p_note, '')) returning id into v_id;
  for i in select * from jsonb_array_elements(p_items) loop
    select coalesce(sum(qty), 0) into v_expected from v_stock_balance
      where product_id = (i->>'product_id')::uuid and location = 'warehouse';
    v_counted := (i->>'counted')::numeric;
    insert into stock_count_lines (count_id, product_id, expected, counted)
    values (v_id, (i->>'product_id')::uuid, v_expected, v_counted);
    if v_counted <> v_expected then
      insert into stock_movements (product_id, qty, from_location, to_location, type, count_id, movement_date)
      values ((i->>'product_id')::uuid, abs(v_counted - v_expected),
              case when v_counted < v_expected then 'warehouse' else 'adjustment' end,
              case when v_counted < v_expected then 'adjustment' else 'warehouse' end,
              'count_adjust', v_id, p_date);
    end if;
  end loop;
  return v_id;
end $$;

-- ───────────── Access: any signed-in user (v1 is Foslyn only) ─────────────

do $$
declare t text;
begin
  foreach t in array array['products','salespeople','settings','sunda_orders','sunda_order_items',
    'pickups','pickup_items','stock_movements','stock_counts','stock_count_lines',
    'instore_sales','instore_sale_items','cash_ups']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "signed in" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;
