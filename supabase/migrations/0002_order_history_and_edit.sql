-- When an order was approved, for the order history timeline.
alter table sunda_orders add column approved_at timestamptz;
update sunda_orders set approved_at = created_at where status = 'approved';

-- Edit an order and its products in one go.
-- items: [{product_id, qty}]. A product can't drop below what was already collected,
-- and a product with collections can't be removed.
create function update_sunda_order(p_id uuid, p_ref text, p_date date, p_amount numeric, p_note text, p_items jsonb)
returns void language plpgsql security invoker as $$
declare r record;
begin
  update sunda_orders
     set sunda_ref = p_ref, order_date = p_date, amount_paid = p_amount, note = nullif(p_note, '')
   where id = p_id;
  if not found then raise exception 'Order not found'; end if;

  for r in
    select b.product_id, b.collected, p.name, (i->>'qty')::numeric as new_qty
      from v_sunda_balance b
      join products p on p.id = b.product_id
      left join jsonb_array_elements(p_items) i on (i->>'product_id')::uuid = b.product_id
     where b.order_id = p_id and b.collected > 0
  loop
    if coalesce(r.new_qty, 0) < r.collected then
      raise exception '% already has % collected, so it can''t be ordered less than that.', r.name, r.collected;
    end if;
  end loop;

  delete from sunda_order_items
   where order_id = p_id
     and product_id not in (select (i->>'product_id')::uuid from jsonb_array_elements(p_items) i);

  insert into sunda_order_items (order_id, product_id, qty)
  select p_id, (i->>'product_id')::uuid, (i->>'qty')::numeric from jsonb_array_elements(p_items) i
  on conflict (order_id, product_id) do update set qty = excluded.qty;
end $$;
