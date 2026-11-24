"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, num, str } from "@/modules/core/form";
import { today } from "@/modules/core/format";
import { requireAdmin } from "@/modules/users/data";
import type { TxnType } from "./data";

/** Accepts 024…, 24…, 233…, +233… or (233)0… and stores +233XXXXXXXXX; anything else is kept as typed. */
function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  const national = digits.replace(/^233/, "").replace(/^0/, "");
  return national.length === 9 ? `+233${national}` : input.trim() || null;
}

export async function saveCustomer(fd: FormData) {
  const id = str(fd, "id");
  const back = id ? `/customers/${id}/edit` : "/customers/new";
  const fields = {
    name: str(fd, "name"),
    code: str(fd, "code").toUpperCase() || null,
    phone: normalizePhone(str(fd, "phone")),
    phone2: normalizePhone(str(fd, "phone2")),
    area: str(fd, "area") || null,
    salesperson_id: str(fd, "salesperson_id") || null,
    notes: str(fd, "notes") || null,
    active: fd.get("active") !== null,
  };
  if (!fields.name) fail(back, "Enter the shop's name.");

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("customers").update(fields).eq("id", id).select("id").single()
    : await supabase.from("customers").insert(fields).select("id").single();
  if (error) fail(back, error.code === "23505" ? "Another customer already has that visit code." : error.message);
  revalidatePath("/customers");
  redirect(`/customers/${data.id}`);
}

const LABEL: Record<TxnType, string> = { credit_sale: "Credit sale", payment: "Payment", write_off: "Write-off" };

export async function recordEntry(fd: FormData) {
  const customerId = str(fd, "customer_id");
  const back = `/customers/${customerId}`;
  const type = str(fd, "type") as TxnType;
  if (!(type in LABEL)) fail(back, "Unknown entry type.");
  const amount = num(fd, "amount");
  if (!(amount > 0)) fail(back, "Enter an amount above zero.");
  if (type === "write_off") {
    await requireAdmin();
    if (!str(fd, "note")) fail(back, "Say why the debt is being written off.");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("customer_transactions").insert({
    customer_id: customerId,
    type,
    amount,
    txn_date: str(fd, "txn_date") || today(),
    salesperson_id: str(fd, "salesperson_id") || null,
    method: type === "payment" ? str(fd, "method") || "cash" : null,
    reference: str(fd, "reference") || null,
    note: str(fd, "note") || null,
  });
  if (error) fail(back, error.message.includes("row-level security") ? "Only an admin can write off a debt." : error.message);
  revalidatePath("/", "layout");
  redirect(`${back}?ok=${encodeURIComponent(`${LABEL[type]} recorded.`)}`);
}

export async function deleteEntry(fd: FormData) {
  await requireAdmin();
  const customerId = str(fd, "customer_id");
  const supabase = await createClient();
  const { error } = await supabase.from("customer_transactions").delete().eq("id", str(fd, "id"));
  if (error) fail(`/customers/${customerId}`, error.message);
  revalidatePath("/", "layout");
  redirect(`/customers/${customerId}?ok=${encodeURIComponent("Entry removed.")}`);
}
