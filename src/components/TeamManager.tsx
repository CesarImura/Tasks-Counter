"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setRole, setActive, renameProfile } from "@/app/actions/team";
import { Button, Card, cx } from "@/components/ui";
import type { Profile, Role } from "@/lib/types";

const ROLE_HELP: Record<Role, string> = {
  admin: "Manages clients, categories and people. Can edit anyone's entries.",
  designer: "Logs their own work. Sees the whole team's log.",
  viewer: "Read-only. For supervisors.",
};

export default function TeamManager({
  people,
  meId,
}: {
  people: Profile[];
  meId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      else {
        setEditing(null);
        router.refresh();
      }
    });
  }

  const active = people.filter((p) => p.is_active);
  const inactive = people.filter((p) => !p.is_active);

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <Card>
        <ul className="divide-y divide-line">
          {active.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-3 px-5 py-3.5"
            >
              {editing === p.id ? (
                <>
                  <input
                    className="field max-w-56"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    autoFocus
                  />
                  <Button
                    className="px-2.5 py-1 text-xs"
                    disabled={pending}
                    onClick={() => run(() => renameProfile(p.id, draftName))}
                  >
                    Save
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-2.5 py-1 text-xs"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {p.name || "—"}
                      {p.id === meId && (
                        <span className="ml-2 text-xs font-normal text-muted">
                          you
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted">{p.email}</p>
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <select
                      className="field-inline w-32"
                      value={p.role}
                      disabled={pending}
                      onChange={(e) =>
                        run(() => setRole(p.id, e.target.value as Role))
                      }
                    >
                      <option value="designer">Designer</option>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                    </select>

                    <Button
                      variant="ghost"
                      className="px-2 py-1 text-xs"
                      onClick={() => {
                        setDraftName(p.name);
                        setEditing(p.id);
                      }}
                    >
                      Rename
                    </Button>

                    <Button
                      variant="ghost"
                      className="px-2 py-1 text-xs"
                      disabled={pending || p.id === meId}
                      title={
                        p.id === meId
                          ? "You can't deactivate yourself"
                          : undefined
                      }
                      onClick={() => run(() => setActive(p.id, false))}
                    >
                      Deactivate
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}

          {active.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-muted">
              Nobody has signed in yet.
            </li>
          )}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-medium text-ink">What the roles mean</h2>
        <dl className="mt-3 space-y-2 text-sm">
          {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
            <div key={r} className="flex gap-3">
              <dt className="w-20 shrink-0 font-medium capitalize text-ink">
                {r}
              </dt>
              <dd className="text-muted">{ROLE_HELP[r]}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {inactive.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted">Deactivated</h2>
          <Card>
            <ul className="divide-y divide-line">
              {inactive.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-3 px-5 py-3 text-muted"
                >
                  <span className={cx("line-through")}>
                    {p.name || p.email}
                  </span>
                  <Button
                    variant="ghost"
                    className="ml-auto px-2 py-1 text-xs"
                    disabled={pending}
                    onClick={() => run(() => setActive(p.id, true))}
                  >
                    Reactivate
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}
