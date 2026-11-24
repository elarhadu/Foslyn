import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { createUser } from "@/modules/users/actions";
import { listUsers, requireAdmin } from "@/modules/users/data";
import { lastSeen } from "@/modules/users/format";
import { Badge, Field, FormSection, Notice, PageHeader, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const me = await requireAdmin();
  const { error, ok } = await searchParams;
  const users = await listUsers();

  return (
    <>
      <PageHeader title="Users" />
      <p className="-mt-3 mb-5 text-sm text-neutral-500">
        Everyone who can sign in. Admins can add logins and change them; staff use the rest of the app.
      </p>
      <Notice error={error} ok={ok} />

      <section className="mb-8 overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="hidden grid-cols-[1.4fr_1.6fr_6rem_6rem_1.2fr_1.5rem] gap-4 border-b border-neutral-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 md:grid">
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
          <span>Access</span>
          <span>Last signed in</span>
          <span />
        </div>
        {users.map((u) => (
          <Link
            key={u.id}
            href={`/users/${u.id}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-neutral-100 px-5 py-3 last:border-0 hover:bg-neutral-50 md:grid-cols-[1.4fr_1.6fr_6rem_6rem_1.2fr_1.5rem]"
          >
            <span className="col-start-1 row-start-1 font-medium md:col-auto md:row-auto">
              {u.name || "—"}
              {u.id === me.id && <span className="ml-2 text-xs font-normal text-neutral-500">(you)</span>}
            </span>
            <span className="col-span-2 truncate text-sm text-neutral-600 md:col-span-1">{u.email}</span>
            <span className="col-start-2 row-start-1 md:col-auto md:row-auto">
              <Badge tone={u.role === "admin" ? "info" : "neutral"}>{u.role === "admin" ? "Admin" : "Staff"}</Badge>
            </span>
            <span className="hidden md:block">
              <Badge tone={u.active ? "good" : "bad"}>{u.active ? "On" : "Off"}</Badge>
            </span>
            <span className="hidden text-sm text-neutral-500 md:block">{lastSeen(u.lastSignIn)}</span>
            <ChevronRight className="hidden h-4 w-4 text-neutral-400 md:block" />
          </Link>
        ))}
      </section>

      <form action={createUser}>
        <FormSection
          title="Add a login"
          description="They can sign in straight away with this email and password. Share the password with them privately and ask them to keep it safe."
        >
          <div className="grid gap-x-5 sm:grid-cols-2">
            <Field label="Full name">
              <input name="full_name" required className={inputClass} />
            </Field>
            <Field label="Email">
              <input name="email" type="email" required autoComplete="off" className={inputClass} />
            </Field>
            <Field label="Starting password (at least 8 characters)">
              <input name="password" type="text" required minLength={8} autoComplete="new-password" className={inputClass} />
            </Field>
            <Field label="Role">
              <select name="role" defaultValue="staff" className={inputClass}>
                <option value="staff">Staff — uses the app</option>
                <option value="admin">Admin — can also manage users</option>
              </select>
            </Field>
          </div>
          <SubmitButton>Add login</SubmitButton>
        </FormSection>
      </form>
    </>
  );
}
