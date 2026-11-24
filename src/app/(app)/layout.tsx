import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/modules/users/data";
import { BottomNav } from "@/components/BottomNav";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const [me, { data: balances }, products, shortages] = await Promise.all([
    getMe(),
    supabase.from("v_sunda_balance").select("order_id, remaining"),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("cash_ups").select("id", { count: "exact", head: true }).eq("status", "open").lt("difference", 0),
  ]);
  const openOrders = new Set((balances ?? []).filter((b) => Number(b.remaining) > 0).map((b) => b.order_id)).size;
  const counts = { openOrders, products: products.count ?? 0, openShortages: shortages.count ?? 0 };

  return (
    <>
      <Sidebar counts={counts} isAdmin={me?.role === "admin"} />
      <div className="lg:pl-[272px]">
        <TopBar name={me?.name ?? ""} openShortages={counts.openShortages} />
        <main className="mx-auto max-w-[1600px] px-4 pb-24 pt-5 lg:px-6 lg:pb-5 print:p-0">{children}</main>
      </div>
      <BottomNav />
    </>
  );
}
