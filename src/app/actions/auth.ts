"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AuthResult = { ok: boolean; error?: string };

/** Sign-up is gated by a shared team code, not left open.
 *  The app is on a public URL, so without this anyone who found it could
 *  create an account and read every client's work. The code lives in a
 *  server-only env var — it is never sent to the browser. */
export async function signUpWithCode(input: {
  name: string;
  email: string;
  password: string;
  code: string;
}): Promise<AuthResult> {
  const expected = process.env.SIGNUP_CODE;

  if (!expected) {
    return {
      ok: false,
      error:
        "Sign-up is closed: no team code is configured on the server. Ask your admin.",
    };
  }

  if (input.code.trim() !== expected) {
    return { ok: false, error: "That team code isn't right." };
  }

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name) return { ok: false, error: "Enter your name." };
  if (input.password.length < 8)
    return { ok: false, error: "Use at least 8 characters for the password." };

  const admin = createAdminClient();

  if (!admin) {
    return {
      ok: false,
      error:
        "Sign-up isn't configured on the server: SUPABASE_SERVICE_ROLE_KEY is missing. See LOGIN.md.",
    };
  }

  // Creating the user through the admin API with email_confirm: true means
  // Supabase never sends anything — no confirmation mail, no magic link, so
  // the built-in 2-emails-per-hour cap can't be hit no matter how the project's
  // "Confirm email" toggle is set. The account is usable immediately.
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { name },
  });

  if (createError) {
    if (/already been registered|already exists/i.test(createError.message))
      return {
        ok: false,
        error: "That email already has an account — sign in instead.",
      };
    return { ok: false, error: createError.message };
  }

  // Now sign them in normally, which is what puts the session cookie in place.
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (signInError) {
    return {
      ok: false,
      error: `Account created, but signing in failed: ${signInError.message}. Try the Sign in tab.`,
    };
  }

  return { ok: true };
}
