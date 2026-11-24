import { notFound } from "next/navigation";
import { setActive, setPassword, updateUser } from "@/modules/users/actions";
import { getUser, requireAdmin } from "@/modules/users/data";
import { Badge, Breadcrumbs, Field, FormSection, Notice, inputClass, softButtonClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { lastSeen } from "@/modules/users/format";

const okMessages: Record<string, string> = {
  details: "Details saved.",
  password: "Password changed. Share the new one with them privately.",
  on: "Access switched on. They can sign in again.",
  off: "Access switched off. They can no longer sign in.",
};

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const me = await requireAdmin();
  const { id } = await params;
  const { error, ok } = await searchParams;
  const user = await getUser(id);
  if (!user) notFound();
  const isMe = user.id === me.id;

  return (
    <>
      <Breadcrumbs items={[{ label: "Users", href: "/users" }, { label: user.name || user.email }]} />
      <header className="mb-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">{user.name || user.email}</h1>
        <Badge tone={user.role === "admin" ? "info" : "neutral"} solid>{user.role === "admin" ? "Admin" : "Staff"}</Badge>
        {!user.active && <Badge tone="bad" solid>Access off</Badge>}
      </header>
      <p className="mb-8 text-sm text-neutral-500">Last signed in: {lastSeen(user.lastSignIn)}</p>

      <Notice error={error} ok={ok ? okMessages[ok] : undefined} />

      <form action={updateUser}>
        <input type="hidden" name="id" value={user.id} />
        <FormSection title="Details" description="Their name shows in the app; the email is what they sign in with.">
          <div className="grid gap-x-5 sm:grid-cols-2">
            <Field label="Full name">
              <input name="full_name" required defaultValue={user.name} className={inputClass} />
            </Field>
            <Field label="Email">
              <input name="email" type="email" required defaultValue={user.email} className={inputClass} />
            </Field>
            <Field label="Role">
              {isMe ? (
                <>
                  <input type="hidden" name="role" value="admin" />
                  <input disabled value="Admin (you can't change your own role)" className={`${inputClass} text-neutral-500`} />
                </>
              ) : (
                <select name="role" defaultValue={user.role} className={inputClass}>
                  <option value="staff">Staff — uses the app</option>
                  <option value="admin">Admin — can also manage users</option>
                </select>
              )}
            </Field>
          </div>
          <SubmitButton>Save details</SubmitButton>
        </FormSection>
      </form>

      <form action={setPassword}>
        <input type="hidden" name="id" value={user.id} />
        <FormSection
          title="Password"
          description={isMe ? "Choose a new password for yourself." : "Set a new password if they've forgotten theirs. It replaces the old one straight away."}
        >
          <div className="grid gap-x-5 sm:grid-cols-2">
            <Field label="New password (at least 8 characters)">
              <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
            </Field>
            <Field label="Type it again">
              <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
            </Field>
          </div>
          <SubmitButton>Change password</SubmitButton>
        </FormSection>
      </form>

      <FormSection
        title="Access"
        description="Switching access off stops them signing in. Everything they recorded stays. It can be switched back on any time."
      >
        {isMe ? (
          <p className="text-sm text-neutral-600">This is your own login, so it can&apos;t be switched off here.</p>
        ) : (
          <form action={setActive} className="flex flex-wrap items-center gap-4">
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="active" value={user.active ? "false" : "true"} />
            <span className="text-sm">
              Access is <strong>{user.active ? "on" : "off"}</strong>.
            </span>
            <button className={softButtonClass(user.active ? "red" : "blue")}>
              {user.active ? "Switch access off" : "Switch access on"}
            </button>
          </form>
        )}
      </FormSection>
    </>
  );
}
