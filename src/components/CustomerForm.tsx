import Link from "next/link";
import { saveCustomer } from "@/modules/customers/actions";
import { prettyPhone } from "@/modules/core/format";
import type { Salesperson } from "@/modules/core/types";
import { Field, FormSection, StickyFooter, inputClass, secondaryButtonClass } from "./ui";
import { SubmitButton } from "./SubmitButton";

type Customer = {
  id?: string;
  name?: string;
  code?: string | null;
  phone?: string | null;
  phone2?: string | null;
  area?: string | null;
  salesperson_id?: string | null;
  notes?: string | null;
  active?: boolean;
};

export function CustomerForm({ customer = { active: true }, salespeople, cancelHref }: {
  customer?: Customer;
  salespeople: Salesperson[];
  cancelHref: string;
}) {
  return (
    <form action={saveCustomer} className="pb-16">
      {customer.id && <input type="hidden" name="id" value={customer.id} />}
      <FormSection title="Shop" description="The visit code is the SUB… number from Sunda's system, if the shop has one.">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Shop name">
            <input name="name" required defaultValue={customer.name} className={inputClass} />
          </Field>
          <Field label="Visit code">
            <input name="code" defaultValue={customer.code ?? ""} placeholder="SUB0000000" className={inputClass} />
          </Field>
          <Field label="Area / town">
            <input name="area" defaultValue={customer.area ?? ""} className={inputClass} />
          </Field>
          <Field label="Salesperson who serves them">
            <select name="salesperson_id" defaultValue={customer.salesperson_id ?? ""} className={inputClass}>
              <option value="">Not assigned</option>
              {salespeople.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
        </div>
      </FormSection>
      <FormSection title="Contact" description="Ghana numbers can be typed any way (024…, 233…, +233…); they're saved in one format so the call and WhatsApp buttons work.">
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Phone">
            <input name="phone" type="tel" defaultValue={prettyPhone(customer.phone)} className={inputClass} />
          </Field>
          <Field label="Second phone (optional)">
            <input name="phone2" type="tel" defaultValue={prettyPhone(customer.phone2)} className={inputClass} />
          </Field>
        </div>
        <Field label="Notes">
          <textarea name="notes" rows={2} defaultValue={customer.notes ?? ""} className={inputClass} />
        </Field>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={customer.active} className="h-4 w-4 accent-brand-600" /> Active customer
        </label>
      </FormSection>
      <StickyFooter>
        <Link href={cancelHref} className={secondaryButtonClass}>Cancel</Link>
        <SubmitButton>Save customer</SubmitButton>
      </StickyFooter>
    </form>
  );
}
