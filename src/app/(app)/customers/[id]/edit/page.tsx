import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSalespeople } from "@/modules/core/data";
import { Breadcrumbs, Notice } from "@/components/ui";
import { CustomerForm } from "@/components/CustomerForm";

export default async function EditCustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const [{ data: customer }, salespeople] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    getSalespeople(true),
  ]);
  if (!customer) notFound();
  return (
    <>
      <Breadcrumbs items={[{ label: "Customers", href: "/customers" }, { label: customer.name, href: `/customers/${id}` }, { label: "Edit" }]} />
      <h1 className="mb-8 text-2xl font-semibold tracking-tight lg:text-3xl">Edit {customer.name}</h1>
      <Notice error={error} />
      <CustomerForm customer={customer} salespeople={salespeople} cancelHref={`/customers/${id}`} />
    </>
  );
}
