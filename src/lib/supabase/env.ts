// Supabase's dashboard now calls the public key the "publishable" key; older projects call it "anon".
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function supabaseConfig(): [string, string] {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase isn't configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env (see .env.example).",
    );
  }
  return [supabaseUrl, supabaseKey];
}
