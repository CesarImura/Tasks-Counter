"use client";

import { useState } from "react";
import { Card, Dot, Empty, cx } from "@/components/ui";
import { buildChangelog } from "@/lib/report";
import { formatDay, formatFullDay } from "@/lib/dates";
import type { Entry } from "@/lib/types";

const COLLAPSED_DAYS = 3;

export default function ChangeLog({
  entries,
  periodLabel,
}: {
  entries: Entry[];
  periodLabel: string;
}) {
  const groups = new Map<
    string,
    { name: string; color: string; entries: Entry[] }
  >();

  for (const e of entries) {
    const id = e.client?.id ?? "unknown";
    if (!groups.has(id)) {
      groups.set(id, {
        name: e.client?.name ?? "Unknown client",
        color: e.client?.color ?? "#64748b",
        entries: [],
      });
    }
    groups.get(id)!.entries.push(e);
  }

  const ordered = [...groups.entries()].sort(
    (a, b) => b[1].entries.length - a[1].entries.length,
  );

  if (ordered.length === 0) {
    return (
      <Empty
        title="Nothing logged in this period"
        hint="Widen the date range, or clear the filters."
      />
    );
  }

  return (
    <div className="space-y-4">
      {ordered.map(([id, group]) => (
        <ClientLog
          key={id}
          name={group.name}
          color={group.color}
          entries={group.entries}
          periodLabel={periodLabel}
        />
      ))}
    </div>
  );
}

function ClientLog({
  name,
  color,
  entries,
  periodLabel,
}: {
  name: string;
  color: string;
  entries: Entry[];
  periodLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const byDate = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!byDate.has(e.work_date)) byDate.set(e.work_date, []);
    byDate.get(e.work_date)!.push(e);
  }

  const dates = [...byDate.keys()].sort((a, b) => b.localeCompare(a));
  const shown = expanded ? dates : dates.slice(0, COLLAPSED_DAYS);
  const hiddenDays = dates.length - shown.length;

  async function copy() {
    const text = buildChangelog({
      clientName: name,
      periodLabel,
      entries,
      formatDate: formatFullDay,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <Dot color={color} />
        <h3 className="font-medium text-ink">{name}</h3>
        <span className="text-xs text-muted">
          {entries.length} {entries.length === 1 ? "task" : "tasks"} ·{" "}
          {dates.length} {dates.length === 1 ? "day" : "days"}
        </span>
        <button
          onClick={copy}
          className="ml-auto rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-slate-100 hover:text-ink"
        >
          {copied ? "Copied" : "Copy changelog"}
        </button>
      </header>

      <div className="divide-y divide-line">
        {shown.map((date) => (
          <div key={date} className="flex gap-4 px-5 py-3">
            <span className="w-16 shrink-0 pt-0.5 text-xs font-medium text-muted tabular-nums">
              {formatDay(date)}
            </span>
            <ul className="min-w-0 flex-1 space-y-3.5">
              {byDate.get(date)!.map((e) => (
                <li key={e.id} className="min-w-0">
                  <p className="text-sm text-ink">{e.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {[
                      e.category?.name,
                      e.user?.name || e.user?.email,
                      e.effort?.name,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {e.notes && (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-muted">
                      {e.notes}
                    </p>
                  )}
                  {e.links?.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {e.links.map((l, i) => (
                        <a
                          key={i}
                          href={l.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700 hover:bg-slate-200"
                        >
                          {l.label} ↗
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {hiddenDays > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className={cx(
            "w-full border-t border-line px-5 py-2.5 text-xs font-medium",
            "text-muted transition hover:bg-slate-50 hover:text-ink",
          )}
        >
          Show {hiddenDays} more {hiddenDays === 1 ? "day" : "days"}
        </button>
      )}

      {expanded && dates.length > COLLAPSED_DAYS && (
        <button
          onClick={() => setExpanded(false)}
          className="w-full border-t border-line px-5 py-2.5 text-xs font-medium text-muted transition hover:bg-slate-50 hover:text-ink"
        >
          Collapse
        </button>
      )}
    </Card>
  );
}
