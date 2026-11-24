import { createClient } from "@/lib/supabase/server";
import { today } from "@/modules/core/format";

export type TxnType = "credit_sale" | "payment" | "write_off";

export type CustomerRow = {
  id: string;
  code: string | null;
  name: string;
  phone: string | null;
  phone2: string | null;
  area: string | null;
  notes: string | null;
  active: boolean;
  salesperson_id: string | null;
  salesperson: string | null;
  balance: number;
  lastPayment: string | null;
};

export async function listCustomers(): Promise<CustomerRow[]> {
  const supabase = await createClient();
  const [{ data: customers, error }, { data: balances }] = await Promise.all([
    supabase.from("customers").select("*, salespeople(name)").order("name"),
    supabase.from("v_customer_balances").select("customer_id, balance, last_payment"),
  ]);
  if (error) throw error;
  const bal = new Map((balances ?? []).map((b) => [b.customer_id, b]));
  return (customers ?? []).map((c) => ({
    ...c,
    salesperson: (c.salespeople as { name: string } | null)?.name ?? null,
    balance: Number(bal.get(c.id)?.balance ?? 0),
    lastPayment: bal.get(c.id)?.last_payment ?? null,
  }));
}

export type Txn = {
  id: string;
  txn_date: string;
  type: TxnType;
  amount: number;
  method: string | null;
  reference: string | null;
  note: string | null;
  salesperson: string | null;
  created_at: string;
};

export async function getCustomer(id: string) {
  const supabase = await createClient();
  const [{ data: customer }, { data: txns }] = await Promise.all([
    supabase.from("customers").select("*, salespeople(name)").eq("id", id).maybeSingle(),
    supabase
      .from("customer_transactions")
      .select("id, txn_date, type, amount, method, reference, note, created_at, salespeople(name)")
      .eq("customer_id", id)
      .order("txn_date")
      .order("created_at"),
  ]);
  if (!customer) return null;
  const ledger: Txn[] = (txns ?? []).map((t) => ({
    ...t,
    amount: Number(t.amount),
    salesperson: (t.salespeople as unknown as { name: string } | null)?.name ?? null,
  }));
  return {
    customer: { ...customer, salesperson: (customer.salespeople as { name: string } | null)?.name ?? null },
    ledger,
    balance: ledger.reduce((s, t) => s + (t.type === "credit_sale" ? t.amount : -t.amount), 0),
    ageing: ageing(ledger),
  };
}

export const AGE_BUCKETS = ["0–30 days", "31–60 days", "61–90 days", "Over 90 days"] as const;

/**
 * How long the money still owed has been owed. Payments and write-offs clear the oldest
 * credit first, so what's left is the newest credit; each remaining amount is aged from its sale date.
 */
export function ageing(ledger: Pick<Txn, "txn_date" | "type" | "amount">[], asOf = today()) {
  const buckets = [0, 0, 0, 0];
  let cleared = ledger.filter((t) => t.type !== "credit_sale").reduce((s, t) => s + t.amount, 0);
  const sales = ledger.filter((t) => t.type === "credit_sale").sort((a, b) => a.txn_date.localeCompare(b.txn_date));
  let oldest: string | null = null;
  for (const s of sales) {
    const left = Math.max(s.amount - cleared, 0);
    cleared = Math.max(cleared - s.amount, 0);
    if (left <= 0) continue;
    oldest ??= s.txn_date;
    const days = Math.round((Date.parse(asOf) - Date.parse(s.txn_date)) / 864e5);
    buckets[days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3] += left;
  }
  return { buckets, oldest };
}

export type Debtor = CustomerRow & { buckets: number[]; oldest: string | null };

/** Every customer who owes money, with their debt split by age. */
export async function getDebtors(): Promise<Debtor[]> {
  const supabase = await createClient();
  const [customers, { data: txns, error }] = await Promise.all([
    listCustomers(),
    supabase.from("customer_transactions").select("customer_id, txn_date, type, amount"),
  ]);
  if (error) throw error;
  const byCustomer = new Map<string, { txn_date: string; type: TxnType; amount: number }[]>();
  for (const t of txns ?? []) {
    const list = byCustomer.get(t.customer_id) ?? [];
    list.push({ txn_date: t.txn_date, type: t.type as TxnType, amount: Number(t.amount) });
    byCustomer.set(t.customer_id, list);
  }
  return customers
    .filter((c) => c.balance > 0.004)
    .map((c) => ({ ...c, ...ageing(byCustomer.get(c.id) ?? []) }))
    .sort((a, b) => b.balance - a.balance);
}
