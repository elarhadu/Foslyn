import { signOut } from "@/modules/core/auth";
import { getMe } from "@/modules/users/data";
import { Card, PageHeader, Row } from "@/components/ui";

const links = [
  { href: "/shop", label: "In-store sale", hint: "Sell from the warehouse, print an invoice" },
  { href: "/customers", label: "Customers", hint: "Shops you supply, their phone numbers and what they owe" },
  { href: "/debtors", label: "Debtors", hint: "Everyone who owes money, by age of debt" },
  { href: "/issue", label: "Issue / return stock", hint: "Old warehouse stock to or from a van" },
  { href: "/invoices", label: "Salesperson invoices", hint: "What each salesperson took, per day" },
  { href: "/stock/count", label: "Daily stock count", hint: "Count the warehouse and see differences" },
  { href: "/products", label: "Products", hint: "Names, units, prices, reorder levels" },
  { href: "/salespeople", label: "Salespeople", hint: "Sales team and vans" },
];

const adminLinks = [{ href: "/users", label: "Users", hint: "Add logins, reset passwords, switch access on or off" }];

export default async function MorePage() {
  const me = await getMe();
  const shown = me?.role === "admin" ? [...links, ...adminLinks] : links;
  return (
    <>
      <PageHeader title="More" />
      <Card>
        {shown.map((l) => (
          <Row key={l.href} href={l.href}>
            <div>
              <div className="font-medium">{l.label}</div>
              <div className="text-sm text-neutral-500">{l.hint}</div>
            </div>
            <span className="text-neutral-400">›</span>
          </Row>
        ))}
      </Card>
      <form action={signOut}>
        <button className="text-sm text-neutral-500 underline">Sign out</button>
      </form>
    </>
  );
}
