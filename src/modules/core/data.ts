import { createClient } from "@/lib/supabase/server";
import type { Product, Salesperson } from "./types";

export async function getProducts(includeInactive = false): Promise<Product[]> {
  const supabase = await createClient();
  let q = supabase.from("products").select("*").order("name");
  if (!includeInactive) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function getSalespeople(includeInactive = false): Promise<Salesperson[]> {
  const supabase = await createClient();
  let q = supabase.from("salespeople").select("*").order("name");
  if (!includeInactive) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

// Balances per product for one location ('warehouse' or 'van:<id>').
export async function getBalances(location: string): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("v_stock_balance").select("product_id, qty").eq("location", location);
  if (error) throw error;
  return new Map(data.map((r) => [r.product_id, Number(r.qty)]));
}
