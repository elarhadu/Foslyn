-- Customers (the shops Foslyn distributes to), their credit and payments, and price snapshots on issues.

-- ───────────── Admin check, for rules only admins may pass ─────────────

create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ───────────── Price on the day ─────────────
-- Prices change with each new price list; an invoice must keep the price it was issued at.

alter table stock_movements add column unit_price numeric(12,2);
update stock_movements m set unit_price = p.price
  from products p where p.id = m.product_id and m.type in ('issue', 'return');

create or replace function move_van_stock(p_salesperson_id uuid, p_type text, p_date date, p_items jsonb,
                                          p_pickup_id uuid default null)
returns void language plpgsql security invoker as $$
declare i jsonb; v_van text := 'van:' || p_salesperson_id;
begin
  if p_type not in ('issue','return') then raise exception 'bad type %', p_type; end if;
  for i in select * from jsonb_array_elements(p_items) loop
    continue when coalesce((i->>'qty')::numeric, 0) <= 0;
    insert into stock_movements (product_id, qty, from_location, to_location, type, salesperson_id, pickup_id, movement_date, unit_price)
    values ((i->>'product_id')::uuid, (i->>'qty')::numeric,
            case when p_type = 'issue' then 'warehouse' else v_van end,
            case when p_type = 'issue' then v_van else 'warehouse' end,
            p_type, p_salesperson_id, p_pickup_id, p_date,
            (select price from products where id = (i->>'product_id')::uuid));
  end loop;
end $$;

-- ───────────── Customers ─────────────

create table customers (
  id uuid primary key default gen_random_uuid(),
  code text unique,                       -- Sunda's store visit code, e.g. SUB0097840
  name text not null,
  phone text,
  phone2 text,
  area text,
  salesperson_id uuid references salespeople(id),
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on customers (salesperson_id);

-- One row per credit sale, payment or write-off. What a customer owes = credit sales − payments − write-offs.
create table customer_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete restrict,
  txn_date date not null default current_date,
  type text not null check (type in ('credit_sale', 'payment', 'write_off')),
  amount numeric(14,2) not null check (amount > 0),
  salesperson_id uuid references salespeople(id),
  method text check (method in ('cash', 'momo', 'bank', 'cheque')),
  reference text,
  note text,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index on customer_transactions (customer_id, txn_date);

create view v_customer_balances with (security_invoker = true) as
select c.id as customer_id,
       coalesce(sum(case when t.type = 'credit_sale' then t.amount else -t.amount end), 0) as balance,
       max(t.txn_date) filter (where t.type = 'payment') as last_payment
from customers c
left join customer_transactions t on t.customer_id = c.id
group by c.id;

-- ───────────── Access ─────────────

alter table customers enable row level security;
create policy "signed in" on customers for all to authenticated using (true) with check (true);

alter table customer_transactions enable row level security;
create policy "signed in can read" on customer_transactions for select to authenticated using (true);
-- Anyone can record credit sales and payments; only admins write off a debt.
create policy "record entries" on customer_transactions for insert to authenticated
  with check (type <> 'write_off' or public.is_admin());
-- Only admins can remove an entry made by mistake; nobody edits one in place.
create policy "admins remove entries" on customer_transactions for delete to authenticated
  using (public.is_admin());
