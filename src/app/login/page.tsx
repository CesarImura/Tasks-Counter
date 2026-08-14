"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signUpWithCode } from "@/app/actions/auth";
import { Button, Card, cx } from "@/components/ui";

type Mode = "signin" | "signup" | "link";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const working = busy || pending;

  function friendly(message: string) {
    if (/rate limit/i.test(message))
      return "Supabase's email limit was hit. You don't need email — sign in with a password instead.";
    if (/invalid login credentials/i.test(message))
      return "That email and password don't match an account.";
    if (/email not confirmed/i.test(message))
      return "That account isn't confirmed yet. An admin can confirm it in Supabase under Authentication → Users.";
    return message;
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setBusy(false);
    if (error) return setError(friendly(error.message));

    router.push("/day");
    router.refresh();
  }

  function signUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await signUpWithCode({ name, email, password, code });
      if (!res.ok) return setError(res.error ?? "Could not create the account.");
      router.push("/day");
      router.refresh();
    });
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    setBusy(false);
    if (error) return setError(friendly(error.message));
    setSent(true);
  }

  if (sent) {
    return (
      <Shell>
        <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Check <strong>{email}</strong> — the link signs you straight in.
        </div>
        <button
          onClick={() => {
            setSent(false);
            setMode("signin");
          }}
          className="mt-3 text-sm text-muted underline underline-offset-2 hover:text-ink"
        >
          Use a password instead
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mt-6 flex rounded-lg border border-line p-0.5">
        {(
          [
            ["signin", "Sign in"],
            ["signup", "Create account"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={cx(
              "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition",
              mode === m || (m === "signin" && mode === "link")
                ? "bg-slate-100 text-ink"
                : "text-muted hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        onSubmit={
          mode === "signup" ? signUp : mode === "link" ? sendLink : signIn
        }
        className="mt-5 space-y-4"
      >
        {mode === "signup" && (
          <div>
            <label htmlFor="name" className="label">
              Your name
            </label>
            <input
              id="name"
              required
              autoFocus
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
              placeholder="Ana Ribeiro"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoFocus={mode !== "signup"}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="you@studio.com"
          />
        </div>

        {mode !== "link" && (
          <div>
            <label htmlFor="password" className="label">
              Password
              {mode === "signup" && (
                <span className="font-normal"> — at least 8 characters</span>
              )}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
              placeholder="••••••••"
            />
          </div>
        )}

        {mode === "signup" && (
          <div>
            <label htmlFor="code" className="label">
              Team code
            </label>
            <input
              id="code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="field"
              placeholder="Ask your admin"
            />
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={working}>
          {working
            ? "Working…"
            : mode === "signup"
              ? "Create account"
              : mode === "link"
                ? "Send me a link"
                : "Sign in"}
        </Button>
      </form>

      <div className="mt-4 text-xs text-muted">
        {mode === "signup" ? (
          <>The team code stops strangers signing up. Ask Cesar for it.</>
        ) : mode === "link" ? (
          <button
            onClick={() => setMode("signin")}
            className="underline underline-offset-2 hover:text-ink"
          >
            Back to password sign-in
          </button>
        ) : (
          <button
            onClick={() => {
              setMode("link");
              setError(null);
            }}
            className="underline underline-offset-2 hover:text-ink"
          >
            Forgot your password? Get a one-time email link instead
          </button>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-8">
        <h1 className="text-xl font-semibold tracking-tight">Tasks Counter</h1>
        <p className="mt-1 text-sm text-muted">
          What the design team finished, and for whom.
        </p>
        {children}
      </Card>
    </main>
  );
}
