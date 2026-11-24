"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, lines, num, str } from "@/modules/core/form";

export async function createOrder(fd: FormData) {
  const items = lines(fd);
  const sunda_ref = str(fd, "sunda_ref");
  if (!sunda_ref) fail("/sunda/new", "Enter the Sunda order ID.");
  if (items.length === 0) fail("/sunda/new", "Add at least one product.");
  if (new Set(items.map((l) => l.product_id)).size !== items.length) fail("/sunda/new", "Each product should appear once.");

  const status = str(fd, "status") === "approved" ? "approved" : "placed";
  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("sunda_orders")
    .insert({
      sunda_ref,
      order_date: str(fd, "order_date"),
      amount_paid: num(fd, "amount_paid"),
      status,
      approved_at: status === "approved" ? new Date().toISOString() : null,
      note: str(fd, "note") || null,
    })
    .select("id")
    .single();
  if (error) fail("/sunda/new", error.code === "23505" ? "That Sunda order ID already exists." : error.message);

  const { error: itemsError } = await supabase
    .from("sunda_order_items")
    .insert(items.map((l) => ({ order_id: order.id, product_id: l.product_id, qty: l.qty })));
  if (itemsError) {
    await supabase.from("sunda_orders").delete().eq("id", order.id);
    fail("/sunda/new", itemsError.message);
  }
  revalidatePath("/sunda");
  redirect(`/sunda/${order.id}`);
}

export async function setOrderStatus(fd: FormData) {
  const id = str(fd, "id");
  const supabase = await createClient();
  const status = str(fd, "status");
  const { error } = await supabase
    .from("sunda_orders")
    .update({ status, ...(status === "approved" && { approved_at: new Date().toISOString() }) })
    .eq("id", id);
  if (error) fail(`/sunda/${id}`, error.message);
  revalidatePath("/", "layout");
}

export async function updateOrder(fd: FormData) {
  const id = str(fd, "id");
  const back = `/sunda/${id}/edit`;
  const items = lines(fd);
  const sunda_ref = str(fd, "sunda_ref");
  if (!sunda_ref) fail(back, "Enter the Sunda order ID.");
  if (items.length === 0) fail(back, "An order needs at least one product.");
  if (new Set(items.map((l) => l.product_id)).size !== items.length) fail(back, "Each product should appear once.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_sunda_order", {
    p_id: id,
    p_ref: sunda_ref,
    p_date: str(fd, "order_date"),
    p_amount: num(fd, "amount_paid"),
    p_note: str(fd, "note"),
    p_items: items.map(({ product_id, qty }) => ({ product_id, qty })),
  });
  if (error) fail(back, error.code === "23505" ? "That Sunda order ID already exists." : error.message);
  revalidatePath("/", "layout");
  redirect(`/sunda/${id}?ok=saved`);
}

export async function createPickup(fd: FormData) {
  const orderId = str(fd, "order_id");
  const back = `/sunda/${orderId}/pickup`;
  const items = lines(fd).map((l) => ({
    product_id: l.product_id,
    qty_waybill: l.qty_waybill ?? l.qty,
    qty_received: l.qty,
  }));
  if (items.length === 0) fail(back, "Add the products on the waybill.");

  const supabase = await createClient();
  const { data: pickupId, error } = await supabase.rpc("create_pickup", {
    p_order_id: orderId,
    p_waybill_no: str(fd, "waybill_no"),
    p_date: str(fd, "pickup_date"),
    p_items: items,
  });
  if (error) fail(back, error.message);
  revalidatePath("/", "layout");
  redirect(`/offload/${pickupId}`);
}
