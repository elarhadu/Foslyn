import { MessageCircle, Phone } from "lucide-react";
import { prettyPhone, telHref, whatsappHref } from "@/modules/core/format";

/** A number with call and WhatsApp buttons. */
export function PhoneLinks({ phone }: { phone: string | null }) {
  if (!phone) return <span className="text-sm text-neutral-400">No phone</span>;
  const ghana = phone.startsWith("+233");
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-sm tabular-nums text-neutral-700">{prettyPhone(phone)}</span>
      {ghana && (
        <>
          <a href={telHref(phone)} aria-label={`Call ${prettyPhone(phone)}`} className="rounded-md p-1 text-brand-600 hover:bg-brand-50">
            <Phone className="h-4 w-4" />
          </a>
          <a href={whatsappHref(phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${prettyPhone(phone)}`} className="rounded-md p-1 text-emerald-600 hover:bg-emerald-50">
            <MessageCircle className="h-4 w-4" />
          </a>
        </>
      )}
    </span>
  );
}
