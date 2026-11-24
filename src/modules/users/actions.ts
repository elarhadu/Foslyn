"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, str } from "@/modules/core/form";
import { requireAdmin, type Role } from "./data";

const MIN_PASSWORD = 8;
const role = (fd: FormData): Role => (str(fd, "role") === "admin" ? "admin" : "staff");
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function authMessage(message: string) {
  if (/already (been )?registered|already exists/i.test(message)) return "There is already a login with that email.";
  if (/password/i.test(message)) return `Password must be at least ${MIN_PASSWORD} characters.`;
  return message;
}

export async function createUser(fd: FormData) {
  await requireAdmin();
  const name = str(fd, "full_name");
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!name) fail("/users", "Enter the person's name.");
  if (!validEmail(email)) fail("/users", "Enter a valid email address.");
  if (password.length < MIN_PASSWORD) fail("/users", `Password must be at least ${MIN_PASSWORD} characters.`);

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // they sign in straight away; no confirmation email
    user_metadata: { full_name: name },
  });
  if (error) fail("/users", authMessage(error.message));

  // The database trigger has made their profile; set the name and role on it.
  const { error: profileError } = await admin.from("profiles").upsert({ id: data.user.id, full_name: name, role: role(fd) });
  if (profileError) fail("/users", profileError.message);
  revalidatePath("/users");
  redirect(`/users?ok=${encodeURIComponent(`${name} can now sign in with ${email}.`)}`);
}

export async function updateUser(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "id");
  const back = `/users/${id}`;
  const name = str(fd, "full_name");
  const email = str(fd, "email").toLowerCase();
  const newRole = role(fd);
  if (!name) fail(back, "Enter the person's name.");
  if (!validEmail(email)) fail(back, "Enter a valid email address.");
  // Keeps at least one admin: the only admin who can reach this page is the one changing it.
  if (id === me.id && newRole !== "admin") fail(back, "You can't remove your own admin role. Ask another admin to do it.");

  const admin = createAdminClient();
  const { data: current } = await admin.auth.admin.getUserById(id);
  if (!current.user) fail("/users", "That login no longer exists.");
  if (current.user.email !== email) {
    const { error } = await admin.auth.admin.updateUserById(id, { email, email_confirm: true });
    if (error) fail(back, authMessage(error.message));
  }
  const { error } = await admin.from("profiles").upsert({ id, full_name: name, role: newRole });
  if (error) fail(back, error.message);
  revalidatePath("/", "layout");
  redirect(`${back}?ok=details`);
}

export async function setPassword(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const back = `/users/${id}`;
  const password = str(fd, "password");
  if (password.length < MIN_PASSWORD) fail(back, `Password must be at least ${MIN_PASSWORD} characters.`);
  if (password !== str(fd, "confirm")) fail(back, "The two passwords don't match.");

  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  if (error) fail(back, authMessage(error.message));
  redirect(`${back}?ok=password`);
}

/** Turning a login off blocks new sign-ins; it doesn't delete anything they recorded. */
export async function setActive(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "id");
  const back = `/users/${id}`;
  const active = str(fd, "active") === "true";
  if (id === me.id && !active) fail(back, "You can't switch off your own login.");

  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: active ? "none" : "876000h", // ~100 years
  });
  if (error) fail(back, error.message);
  revalidatePath("/users");
  redirect(`${back}?ok=${active ? "on" : "off"}`);
}
