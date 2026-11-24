"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, num, str } from "@/modules/core/form";
import { DENOMINATIONS, totalOf } from "./denominations";

export async function saveCashUp(fd: FormData) {
  const salesperson_id = str(fd, "salesperson_id");
  if (!salesperson_id) fail("/cash", "Choose a salesperson.");
  if (str(fd, "declared") === "") fail("/cash", "Enter the amount the salesperson recorded.");

  const denominations: Record<string, number> = {};
  for (const d of DENOMINATIONS) {
    const n = Math.max(0, Math.floor(num(fd, `d_${d}`)));
    if (n) denominations[String(d)] = n;
  }
  const counted = totalOf(denominations);
  const declared = num(fd, "declared");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_ups")
    .upsert(
      {
        salesperson_id,
        cash_date: str(fd, "cash_date"),
        declared,
        counted,
        denominations,
        status: counted === declared ? "settled" : "open",
        note: str(fd, "note") || null,
      },
      { onConflict: "salesperson_id,cash_date" },
    )
    .select("id")
    .single();
  if (error) fail("/cash", error.message);
  revalidatePath("/", "layout");
  redirect(`/cash/${data.id}`);
}

export async function updateCashStatus(fd: FormData) {
  const id = str(fd, "id");
  const supabase = await createClient();
  const { error } = await supabase
    .from("cash_ups")
    .update({ status: str(fd, "status"), note: str(fd, "note") || null })
    .eq("id", id);
  if (error) fail(`/cash/${id}`, error.message);
  revalidatePath("/", "layout");
  redirect(`/cash/${id}`);
}
