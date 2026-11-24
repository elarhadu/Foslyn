"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, lines, str } from "@/modules/core/form";
import { today } from "@/modules/core/format";

export async function recordSale(fd: FormData) {
  const items = lines(fd);
  if (items.length === 0) fail("/shop", "Add at least one product.");

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("record_instore_sale", {
    p_date: str(fd, "sale_date") || today(),
    p_customer: str(fd, "customer_name"),
    p_items: items.map((l) => ({ product_id: l.product_id, qty: l.qty, unit_price: l.unit_price ?? 0 })),
  });
  if (error) fail("/shop", error.message);
  revalidatePath("/", "layout");
  redirect(`/shop/${id}`);
}
