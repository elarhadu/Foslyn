"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, num, str } from "@/modules/core/form";

function productFields(fd: FormData) {
  return {
    name: str(fd, "name"),
    category: str(fd, "category") || null,
    unit: str(fd, "unit") || "carton",
    pieces_per_unit: num(fd, "pieces_per_unit") || 1,
    cost_price: num(fd, "cost_price"),
    price: num(fd, "price"),
    retail_price: num(fd, "retail_price"),
    reorder_level: num(fd, "reorder_level"),
    active: fd.get("active") !== null,
  };
}

export async function saveProduct(fd: FormData) {
  const id = str(fd, "id");
  const back = id ? `/products/${id}` : "/products/new";
  const fields = productFields(fd);
  if (!fields.name) fail(back, "Product name is required.");

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("products").update(fields).eq("id", id)
    : await supabase.from("products").insert(fields);
  if (error) fail(back, error.message);
  revalidatePath("/products");
  redirect("/products");
}

export async function saveSalesperson(fd: FormData) {
  const id = str(fd, "id");
  const fields = {
    name: str(fd, "name"),
    phone: str(fd, "phone") || null,
    van_label: str(fd, "van_label") || null,
    active: fd.get("active") !== null,
  };
  if (!fields.name) fail("/salespeople", "Name is required.");

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("salespeople").update(fields).eq("id", id)
    : await supabase.from("salespeople").insert(fields);
  if (error) fail("/salespeople", error.message);
  revalidatePath("/salespeople");
  redirect("/salespeople");
}
