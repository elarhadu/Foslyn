import { getSalespeople } from "@/modules/core/data";
import { Breadcrumbs, Notice } from "@/components/ui";
import { CustomerForm } from "@/components/CustomerForm";

export default async function NewCustomerPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const salespeople = await getSalespeople();
  return (
    <>
      <Breadcrumbs items={[{ label: "Customers", href: "/customers" }, { label: "Add customer" }]} />
      <h1 className="mb-8 text-2xl font-semibold tracking-tight lg:text-3xl">Add customer</h1>
      <Notice error={error} />
      <CustomerForm salespeople={salespeople} cancelHref="/customers" />
    </>
  );
}
