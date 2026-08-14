"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { renameProfile } from "@/app/actions/team";
import { Button, Card } from "@/components/ui";
import type { Profile } from "@/lib/types";

export default function AccountForm({ me }: { me: Profile }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const [name, setName] = useState(me.name);
  const [nameNote, setNameNote] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [passNote, setPassNote] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);

  function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameNote(null);
    start(async () => {
      const res = await renameProfile(me.id, name);
      setNameNote(res.ok ? "Saved." : (res.error ?? "Could not save."));
      if (res.ok) router.refresh();
    });
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassNote(null);
    setPassError(null);

    if (password.length < 8) return setPassError("Use at least 8 characters.");
    if (password !== confirm)
      return setPassError("The two passwords don't match.");

    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) return setPassError(error.message);

    setPassword("");
    setConfirm("");
    setPassNote("Password updated. It works from your next sign-in.");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-ink">Your name</h2>
        <p className="mt-1 text-xs text-muted">
          This is what shows on every entry you log and in the week grid.
        </p>

        <form onSubmit={saveName} className="mt-4 space-y-3">
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Your name"
          />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
            {nameNote && <span className="text-xs text-muted">{nameNote}</span>}
          </div>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-ink">Password</h2>
        <p className="mt-1 text-xs text-muted">
          Set one and you can sign in without waiting on an email.
        </p>

        <form onSubmit={savePassword} className="mt-4 space-y-3">
          <div>
            <label htmlFor="new-password" className="label">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="label">
              Repeat it
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              className="field"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>

          {passError && (
            <p className="text-sm text-red-600" role="alert">
              {passError}
            </p>
          )}

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={busy}>
              {busy ? "Updating…" : "Update password"}
            </Button>
            {passNote && (
              <span className="text-xs text-emerald-700">{passNote}</span>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
