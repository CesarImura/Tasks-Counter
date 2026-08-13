"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createTaxonomyItem,
  updateTaxonomyItem,
  setTaxonomyActive,
  moveTaxonomyItem,
  type TaxonomyKind,
} from "@/app/actions/taxonomy";
import { Button, Card, Dot, cx } from "@/components/ui";

export const PALETTE = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#8b5cf6",
  "#ef4444",
  "#84cc16",
  "#0ea5e9",
  "#f43f5e",
  "#14b8a6",
  "#64748b",
];

export type TaxonomyRow = {
  id: string;
  name: string;
  color: string;
  code?: string | null;
  sort_order: number;
  is_active: boolean;
};

export default function TaxonomyManager({
  kind,
  rows,
  usage,
  withCode = false,
}: {
  kind: TaxonomyKind;
  rows: TaxonomyRow[];
  usage: Record<string, number>;
  withCode?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [color, setColor] = useState(PALETTE[0]);

  const active = rows.filter((r) => r.is_active);
  const archived = rows.filter((r) => !r.is_active);
  const noun = kind === "clients" ? "client" : "category";

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      else router.refresh();
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    run(async () => {
      const res = await createTaxonomyItem(kind, { name: value, color, code });
      if (res.ok) {
        setName("");
        setCode("");
        setColor(PALETTE[(active.length + 1) % PALETTE.length]);
      }
      return res;
    });
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1">
            <label htmlFor="new-name" className="label">
              New {noun}
            </label>
            <input
              id="new-name"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kind === "clients" ? "Client name" : "e.g. Social post"
              }
            />
          </div>

          {withCode && (
            <div className="w-28">
              <label htmlFor="new-code" className="label">
                Short code
              </label>
              <input
                id="new-code"
                className="field"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ABC"
                maxLength={6}
              />
            </div>
          )}

          <div>
            <span className="label">Colour</span>
            <ColorPicker value={color} onChange={setColor} />
          </div>

          <Button type="submit" disabled={pending || !name.trim()}>
            Add
          </Button>
        </form>

        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </Card>

      <Card>
        <ul className="divide-y divide-line">
          {active.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-muted">
              No {noun}s yet. Add your first one above.
            </li>
          )}

          {active.map((row, i) => (
            <li key={row.id} className="flex items-center gap-3 px-5 py-3">
              <div className="flex flex-col">
                <button
                  aria-label="Move up"
                  disabled={i === 0 || pending}
                  onClick={() => run(() => moveTaxonomyItem(kind, row.id, "up"))}
                  className="px-1 text-xs leading-none text-slate-400 hover:text-ink disabled:opacity-25"
                >
                  ▲
                </button>
                <button
                  aria-label="Move down"
                  disabled={i === active.length - 1 || pending}
                  onClick={() =>
                    run(() => moveTaxonomyItem(kind, row.id, "down"))
                  }
                  className="px-1 text-xs leading-none text-slate-400 hover:text-ink disabled:opacity-25"
                >
                  ▼
                </button>
              </div>

              {editing === row.id ? (
                <EditRow
                  row={row}
                  withCode={withCode}
                  pending={pending}
                  onCancel={() => setEditing(null)}
                  onSave={(patch) =>
                    run(async () => {
                      const res = await updateTaxonomyItem(kind, row.id, patch);
                      if (res.ok) setEditing(null);
                      return res;
                    })
                  }
                />
              ) : (
                <>
                  <Dot color={row.color} />
                  <span className="font-medium text-ink">{row.name}</span>
                  {row.code && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-muted">
                      {row.code}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted">
                    {usage[row.id] ?? 0} entries
                  </span>
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-xs"
                    onClick={() => setEditing(row.id)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-xs"
                    disabled={pending}
                    onClick={() =>
                      run(() => setTaxonomyActive(kind, row.id, false))
                    }
                  >
                    Archive
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {archived.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted">Archived</h2>
          <p className="mb-3 text-sm text-muted">
            Hidden from the logging form, but every past entry still shows them —
            which is why old reports don&apos;t change.
          </p>
          <Card>
            <ul className="divide-y divide-line">
              {archived.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center gap-3 px-5 py-3 text-muted"
                >
                  <Dot color={row.color} />
                  <span className={cx("line-through")}>{row.name}</span>
                  <span className="ml-auto text-xs">
                    {usage[row.id] ?? 0} entries
                  </span>
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-xs"
                    disabled={pending}
                    onClick={() =>
                      run(() => setTaxonomyActive(kind, row.id, true))
                    }
                  >
                    Restore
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

function EditRow({
  row,
  withCode,
  pending,
  onSave,
  onCancel,
}: {
  row: TaxonomyRow;
  withCode: boolean;
  pending: boolean;
  onSave: (patch: { name: string; color: string; code?: string }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(row.name);
  const [code, setCode] = useState(row.code ?? "");
  const [color, setColor] = useState(row.color);

  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <input
        className="field max-w-56"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />
      {withCode && (
        <input
          className="field w-24"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={6}
          placeholder="Code"
        />
      )}
      <ColorPicker value={color} onChange={setColor} />
      <div className="ml-auto flex gap-2">
        <Button
          className="px-2.5 py-1 text-xs"
          disabled={pending}
          onClick={() => onSave({ name, color, code })}
        >
          Save
        </Button>
        <Button
          variant="ghost"
          className="px-2.5 py-1 text-xs"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`Colour ${c}`}
          onClick={() => onChange(c)}
          className={cx(
            "size-6 rounded-full border-2 transition",
            value === c ? "border-ink" : "border-transparent hover:scale-110",
          )}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
}
