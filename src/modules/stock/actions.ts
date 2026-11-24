"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, lines, str } from "@/modules/core/form";
import { today } from "@/modules/core/format";

/** Split a fresh pickup across salespeople. Fields are named q_<salespersonId>_<productId>. */
export async function offload(fd: FormData) {
  const pickupId = str(fd, "pickup_id");
  const back = `/offload/${pickupId}`;
  const date = str(fd, "date") || today();

  const bySalesperson = new Map<string, { product_id: string; qty: number }[]>();
  const totals = new Map<string, number>();
  for (const [key, value] of fd.entries()) {
    const m = /^q_([0-9a-f-]{36})_([0-9a-f-]{36})$/.exec(key);
    const q = Number(value);
    if (!m || !(q > 0)) continue;
    const [, sp, product_id] = m;
    bySalesperson.set(sp, [...(bySalesperson.get(sp) ?? []), { product_id, qty: q }]);
    totals.set(product_id, (totals.get(product_id) ?? 0) + q);
  }
  if (bySalesperson.size === 0) fail(back, "Enter what each salesperson took.");

  const supabase = await createClient();
  const [{ data: received }, { data: issued }] = await Promise.all([
    supabase.from("pickup_items").select("product_id, qty_received").eq("pickup_id", pickupId),
    supabase.from("stock_movements").select("product_id, qty").eq("pickup_id", pickupId).eq("type", "issue"),
  ]);
  for (const [product_id, q] of totals) {
    const got = Number(received?.find((r) => r.product_id === product_id)?.qty_received ?? 0);
    const already = (issued ?? []).filter((i) => i.product_id === product_id).reduce((s, i) => s + Number(i.qty), 0);
    if (q > got - already) fail(back, "Salespeople can't take more than what's left from this pickup.");
  }

  for (const [sp, items] of bySalesperson) {
    const { error } = await supabase.rpc("move_van_stock", {
      p_salesperson_id: sp,
      p_type: "issue",
      p_date: date,
      p_items: items,
      p_pickup_id: pickupId,
    });
    if (error) fail(back, error.message);
  }
  revalidatePath("/", "layout");
  redirect(`${back}?ok=1`);
}

/** Issue old warehouse stock to a van, or take unsold stock back. */
export async function moveVanStock(fd: FormData) {
  const type = str(fd, "type") === "return" ? "return" : "issue";
  const salespersonId = str(fd, "salesperson_id");
  const items = lines(fd);
  if (!salespersonId) fail("/issue", "Choose a salesperson.");
  if (items.length === 0) fail("/issue", "Add at least one product.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("move_van_stock", {
    p_salesperson_id: salespersonId,
    p_type: type,
    p_date: str(fd, "date") || today(),
    p_items: items.map(({ product_id, qty }) => ({ product_id, qty })),
  });
  if (error) fail("/issue", error.message);
  revalidatePath("/", "layout");
  redirect(`/issue?ok=${type}`);
}

export async function saveStockCount(fd: FormData) {
  const items: { product_id: string; counted: number }[] = [];
  for (const [key, value] of fd.entries()) {
    const m = /^count_([0-9a-f-]{36})$/.exec(key);
    if (m && String(value).trim() !== "") items.push({ product_id: m[1], counted: Number(value) });
  }
  if (items.length === 0) fail("/stock/count", "Enter at least one count.");

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("save_stock_count", {
    p_date: str(fd, "date") || today(),
    p_note: str(fd, "note"),
    p_items: items,
  });
  if (error) fail("/stock/count", error.message);
  revalidatePath("/", "layout");
  redirect(`/stock/count/${id}`);
}
