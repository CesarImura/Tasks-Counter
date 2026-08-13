"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import EntryForm from "@/components/EntryForm";
import { Button, Card, Dot, Empty } from "@/components/ui";
import { deleteEntry, repeatPreviousDay } from "@/app/actions/entries";
import type { Entry, Profile, Taxonomy } from "@/lib/types";

export default function DayBoard({
  date,
  entries,
  taxonomy,
  me,
  groupBy,
}: {
  date: string;
  entries: Entry[];
  taxonomy: Taxonomy;
  me: Profile;
  groupBy: "designer" | "client";
}) {
  const router = useRouter();
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canWrite = me.role !== "viewer";

  const groups = new Map<string, { label: string; color?: string; rows: Entry[] }>();
  for (const e of entries) {
    const key =
      groupBy === "designer" ? (e.user?.id ?? "?") : (e.client?.id ?? "?");
    const label =
      groupBy === "designer"
        ? (e.user?.name || e.user?.email || "Unknown")
        : (e.client?.name ?? "Unknown");
    const color = groupBy === "client" ? e.client?.color : undefined;
    if (!groups.has(key)) groups.set(key, { label, color, rows: [] });
    groups.get(key)!.rows.push(e);
  }
  const ordered = [...groups.values()].sort((a, b) =>
    a.label.localeCompare(b.label),
  );

  return (
    <div className="space-y-5">
      {canWrite && !composing && !editing && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setComposing(true)}>Log finished work</Button>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              setError(null);
              start(async () => {
                const res = await repeatPreviousDay(date);
                if (!res.ok) setError(res.error ?? "Could not copy.");
                else router.refresh();
              });
            }}
          >
            {pending ? "Copying…" : "Repeat my previous day"}
          </Button>
        </div>
      )}

      {error && (
        <p className="text-sm text-amber-700" role="alert">
          {error}
        </p>
      )}

      {(composing || editing) && (
        <EntryForm
          taxonomy={taxonomy}
          me={me}
          defaultDate={date}
          entry={editing ?? undefined}
          onDone={() => {
            setComposing(false);
            setEditing(null);
          }}
        />
      )}

      {entries.length === 0 ? (
        <Empty
          title="Nothing finished on this day"
          hint={
            canWrite
              ? "Log the first task, or jump to another date."
              : "Nothing has been logged here yet."
          }
        />
      ) : (
        <div className="space-y-5">
          {ordered.map((group) => (
            <section key={group.label}>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted">
                {group.color && <Dot color={group.color} />}
                {group.label}
                <span className="text-xs font-normal">
                  · {group.rows.length}
                </span>
              </h2>

              <Card>
                <ul className="divide-y divide-line">
                  {group.rows.map((e) => (
                    <EntryRow
                      key={e.id}
                      entry={e}
                      groupBy={groupBy}
                      canEdit={
                        me.role === "admin" ||
                        (me.role === "designer" && e.user_id === me.id)
                      }
                      onEdit={() => setEditing(e)}
                      onDelete={() =>
                        start(async () => {
                          const res = await deleteEntry(e.id);
                          if (!res.ok) setError(res.error ?? "Could not delete.");
                          else router.refresh();
                        })
                      }
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function EntryRow({
  entry,
  groupBy,
  canEdit,
  onEdit,
  onDelete,
}: {
  entry: Entry;
  groupBy: "designer" | "client";
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{entry.title}</p>

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
          {groupBy === "designer" && entry.client && (
            <span className="inline-flex items-center gap-1.5">
              <Dot color={entry.client.color} />
              {entry.client.name}
            </span>
          )}
          {groupBy === "client" && entry.user && (
            <span>{entry.user.name || entry.user.email}</span>
          )}
          {entry.category && <span>· {entry.category.name}</span>}
          {entry.effort && <span>· {entry.effort.name}</span>}
        </div>

        {entry.notes && (
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
            {entry.notes}
          </p>
        )}

        {entry.links?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {entry.links.map((l, i) => (
              <a
                key={i}
                href={l.url}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-200"
              >
                {l.label} ↗
              </a>
            ))}
          </div>
        )}
      </div>

      {canEdit && (
        <div className="flex gap-1">
          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={onEdit}>
            Edit
          </Button>
          {confirming ? (
            <>
              <Button
                variant="danger"
                className="px-2 py-1 text-xs"
                onClick={onDelete}
              >
                Delete
              </Button>
              <Button
                variant="ghost"
                className="px-2 py-1 text-xs"
                onClick={() => setConfirming(false)}
              >
                No
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              className="px-2 py-1 text-xs"
              onClick={() => setConfirming(true)}
            >
              Delete
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
