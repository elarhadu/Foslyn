import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type Role = "admin" | "staff";

/** The signed-in user with their profile, or null when signed out. */
export async function getMe() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? "",
    name: profile?.full_name || user.email || "",
    role: (profile?.role ?? "staff") as Role,
  };
}

/** Sends anyone who isn't an admin back to the dashboard. */
export async function requireAdmin() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.role !== "admin") redirect("/");
  return me;
}

export type AppUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  lastSignIn: string | null;
  createdAt: string;
};

const isBanned = (bannedUntil?: string | null) => !!bannedUntil && Date.parse(bannedUntil) > Date.now();

export async function listUsers(): Promise<AppUser[]> {
  const admin = createAdminClient();
  const [{ data, error }, { data: profiles }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, full_name, role"),
  ]);
  if (error) throw error;
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return data.users
    .map((u) => ({
      id: u.id,
      email: u.email ?? "",
      name: byId.get(u.id)?.full_name ?? "",
      role: (byId.get(u.id)?.role ?? "staff") as Role,
      active: !isBanned(u.banned_until),
      lastSignIn: u.last_sign_in_at ?? null,
      createdAt: u.created_at,
    }))
    .sort((a, b) => Number(b.role === "admin") - Number(a.role === "admin") || (a.name || a.email).localeCompare(b.name || b.email));
}

export async function getUser(id: string): Promise<AppUser | null> {
  const admin = createAdminClient();
  const [{ data, error }, { data: profile }] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("profiles").select("full_name, role").eq("id", id).maybeSingle(),
  ]);
  if (error || !data.user) return null;
  const u = data.user;
  return {
    id: u.id,
    email: u.email ?? "",
    name: profile?.full_name ?? "",
    role: (profile?.role ?? "staff") as Role,
    active: !isBanned(u.banned_until),
    lastSignIn: u.last_sign_in_at ?? null,
    createdAt: u.created_at,
  };
}
