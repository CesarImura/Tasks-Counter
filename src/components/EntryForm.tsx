"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createEntry, updateEntry, type EntryInput } from "@/app/actions/entries";
import { Button, Card, cx } from "@/components/ui";
import type { Entry, EntryLink, Profile, Taxonomy } from "@/lib/types";

type Props = {
  taxonomy: Taxonomy;
  me: Profile;
  defaultDate: string;
  entry?: Entry;
  onDone: () => void;
};

export default function EntryForm({
  taxonomy,
  me,
  defaultDate,
  entry,
  onDone,
}: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canAssign = me.role === "admin";

  const [form, setForm] = useState<EntryInput>({
    work_date: entry?.work_date ?? defaultDate,
    user_id: entry?.user_id ?? me.id,
    client_id: entry?.client_id ?? taxonomy.clients[0]?.id ?? "",
    category_id: entry?.category_id ?? taxonomy.categories[0]?.id ?? "",
    effort_id: entry?.effort_id ?? null,
    title: entry?.title ?? "",
    notes: entry?.notes ?? "",
    links: entry?.links?.length ? entry.links : [{ label: "", url: "" }],
  });

  function set<K extends keyof EntryInput>(key: K, value: EntryInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setLink(i: number, patch: Partial<EntryLink>) {
    setForm((f) => {
      const links = f.links.map((l, idx) =>
        idx === i ? { ...l, ...patch } : l,
      );
      // Keep exactly one empty row at the end so there is always somewhere to paste.
      if (i === links.length - 1 && (links[i].url || links[i].label)) {
        links.push({ label: "", url: "" });
      }
      return { ...f, links };
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = entry
        ? await updateEntry(entry.id, form)
        : await createEntry(form);

      if (!res.ok) {
        setError(res.error ?? "Could not save.");
        return;
      }
      router.refresh();
      onDone();
    });
  }

  const missingTaxonomy =
    taxonomy.clients.length === 0 || taxonomy.categories.length === 0;

  if (missingTaxonomy) {
    return (
      <Card className="p-5 text-sm text-muted">
        You need at least one client and one category before anything can be
        logged.{" "}
        {me.role === "admin" ? (
          <>Add them under <strong>Admin</strong>.</>
        ) : (
          <>Ask an admin to set them up.</>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="title" className="label">
            What did you finish?
          </label>
          <input
            id="title"
            className="field"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Carousel for the September launch"
            autoFocus
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="client" className="label">
              Client
            </label>
            <select
              id="client"
              className="field"
              value={form.client_id}
              onChange={(e) => set("client_id", e.target.value)}
            >
              {taxonomy.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="category" className="label">
              Category
            </label>
            <select
              id="category"
              className="field"
              value={form.category_id}
              onChange={(e) => set("category_id", e.target.value)}
            >
              {taxonomy.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="date" className="label">
              Date
            </label>
            <input
              id="date"
              type="date"
              className="field"
              value={form.work_date}
              onChange={(e) => set("work_date", e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-6">
          <div>
            <span className="label">Effort</span>
            <div className="flex gap-1.5">
              {taxonomy.efforts.map((eff) => {
                const on = form.effort_id === eff.id;
                return (
                  <button
                    key={eff.id}
                    type="button"
                    onClick={() => set("effort_id", on ? null : eff.id)}
                    className={cx(
                      "size-9 rounded-lg border text-sm font-medium transition",
                      on
                        ? "border-accent bg-accent text-white"
                        : "border-line bg-white text-muted hover:border-slate-300 hover:text-ink",
                    )}
                    title={`Weight ${eff.weight}`}
                  >
                    {eff.name}
                  </button>
                );
              })}
              <span className="self-center pl-2 text-xs text-muted">
                optional
              </span>
            </div>
          </div>

          {canAssign && (
            <div className="min-w-44">
              <label htmlFor="designer" className="label">
                Logged for
              </label>
              <select
                id="designer"
                className="field"
                value={form.user_id}
                onChange={(e) => set("user_id", e.target.value)}
              >
                {taxonomy.team
                  .filter((p) => p.role !== "viewer")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.email}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="notes" className="label">
            Notes <span className="font-normal">(optional)</span>
          </label>
          <textarea
            id="notes"
            className="field min-h-20"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Anything a supervisor would need to understand this later"
          />
        </div>

        <div>
          <span className="label">Links (optional)</span>
          <div className="space-y-2">
            {form.links.map((link, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className="field w-36"
                  value={link.label}
                  onChange={(e) => setLink(i, { label: e.target.value })}
                  placeholder="Figma"
                />
                <input
                  className="field flex-1"
                  value={link.url}
                  onChange={(e) => setLink(i, { url: e.target.value })}
                  placeholder="https://…"
                />
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : entry ? "Save changes" : "Log it"}
          </Button>
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
