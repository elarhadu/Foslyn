import { signIn } from "@/modules/core/auth";
import { Field, Notice, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-1 text-2xl font-semibold">Foslyn</h1>
      <p className="mb-6 text-neutral-500">Sign in to manage stock and cash.</p>
      <Notice error={error} />
      <form action={signIn}>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Password">
          <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
        </Field>
        <SubmitButton className="w-full">Sign in</SubmitButton>
      </form>
    </main>
  );
}
