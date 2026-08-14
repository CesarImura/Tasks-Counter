"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  buildReport,
  reportFilename,
  type ReportDetail,
  type ReportGroupBy,
} from "@/lib/report";
import { fetchReportEntries } from "@/app/actions/report";
import {
  addDays,
  describeRange,
  endOfMonth,
  endOfYear,
  startOfMonth,
  startOfWeek,
  startOfYear,
  todayISO,
} from "@/lib/dates";
import { Button, cx } from "@/components/ui";
import type { Entry, Filters } from "@/lib/types";

type RangeKey = "view" | "day" | "week" | "month" | "year" | "custom";

export default function ReportExport({
  initialFrom,
  initialTo,
  initialEntries,
  filters,
  filterNote,
  defaultGroupBy = "client",
}: {
  initialFrom: string;
  initialTo: string;
  initialEntries: Entry[];
  filters: Filters;
  /** Human-readable version of `filters` — the page resolves the ids to names. */
  filterNote?: string;
  defaultGroupBy?: ReportGroupBy;
}) {
  const [open, setOpen] = useState(false);
  const [groupBy, setGroupBy] = useState<ReportGroupBy>(defaultGroupBy);
  const [detail, setDetail] = useState<ReportDetail>("full");

  const [rangeKey, setRangeKey] = useState<RangeKey>("view");
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const periodLabel = describeRange(from, to);

  const text = useMemo(
    () =>
      buildReport({
        periodLabel,
        entries,
        groupBy,
        detail,
        filterNote,
      }),
    [periodLabel, entries, groupBy, detail, filterNote],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function load(nextFrom: string, nextTo: string, key: RangeKey) {
    setRangeKey(key);
    setFrom(nextFrom);
    setTo(nextTo);
    setError(null);

    // The page already loaded this exact range, so don't ask the server again.
    if (nextFrom === initialFrom && nextTo === initialTo) {
      setEntries(initialEntries);
      return;
    }

    start(async () => {
      const res = await fetchReportEntries(nextFrom, nextTo, filters);
      if (!res.ok) {
        setError(res.error ?? "Could not load that range.");
        return;
      }
      setEntries(res.entries ?? []);
    });
  }

  function pick(key: RangeKey) {
    const today = todayISO();
    if (key === "view") return load(initialFrom, initialTo, "view");
    if (key === "day") return load(today, today, "day");
    if (key === "week")
      return load(startOfWeek(today), addDays(startOfWeek(today), 6), "week");
    if (key === "month")
      return load(startOfMonth(today), endOfMonth(today), "month");
    if (key === "year") return load(startOfYear(today), endOfYear(today), "year");
    setRangeKey("custom");
  }

  async function copy() {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  }

  function download() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = reportFilename(periodLabel);
    a.click();
    URL.revokeObjectURL(url);
  }

  const RANGES: [RangeKey, string][] = [
    ["view", "This view"],
    ["day", "Today"],
    ["week", "This week"],
    ["month", "This month"],
    ["year", "This year"],
    ["custom", "Custom"],
  ];

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Export report
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Export report"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-xl border border-line bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-semibold tracking-tight">Export report</h2>
                <p className="text-sm text-muted">{periodLabel}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-lg px-2 py-1 text-muted transition hover:bg-slate-100 hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <div>
                <span className="label">Period</span>
                <div className="flex flex-wrap gap-1 rounded-lg border border-line p-0.5">
                  {RANGES.map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => pick(key)}
                      className={cx(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition",
                        rangeKey === key
                          ? "bg-slate-100 text-ink"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {rangeKey === "custom" && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={from}
                    max={to}
                    aria-label="From"
                    className="field-inline"
                    onChange={(e) =>
                      e.target.value && load(e.target.value, to, "custom")
                    }
                  />
                  <span className="text-xs text-muted">to</span>
                  <input
                    type="date"
                    value={to}
                    min={from}
                    aria-label="To"
                    className="field-inline"
                    onChange={(e) =>
                      e.target.value && load(from, e.target.value, "custom")
                    }
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <Toggle
                  label="Group by"
                  value={groupBy}
                  onChange={(v) => setGroupBy(v as ReportGroupBy)}
                  options={[
                    ["client", "Client"],
                    ["category", "Category"],
                    ["designer", "Designer"],
                  ]}
                />
                <Toggle
                  label="Detail"
                  value={detail}
                  onChange={(v) => setDetail(v as ReportDetail)}
                  options={[
                    ["full", "Every task"],
                    ["summary", "Totals only"],
                  ]}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}

              <textarea
                readOnly
                value={pending ? "Loading…" : text}
                onFocus={(e) => e.currentTarget.select()}
                className="field h-72 resize-y font-mono text-xs leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={copy} disabled={pending}>
                  {copied ? "Copied" : "Copy for WhatsApp"}
                </Button>
                <Button variant="secondary" onClick={download} disabled={pending}>
                  Download .txt
                </Button>
                <span className="text-xs text-muted">
                  {text.length.toLocaleString()} characters
                </span>
              </div>

              {copyFailed && (
                <p className="text-xs text-amber-700">
                  Copying was blocked by the browser — select the text above and
                  copy it manually.
                </p>
              )}

              {text.length > 20000 && (
                <p className="text-xs text-amber-700">
                  This is long for a chat message. Download the .txt and send it
                  as a file, or switch Detail to Totals only.
                </p>
              )}

              <p className="text-xs text-muted">
                The <code>*asterisks*</code> turn into bold when pasted into
                WhatsApp. Anywhere else they stay as plain characters.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Toggle({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="flex rounded-lg border border-line p-0.5">
        {options.map(([v, l]) => (
          <button
            key={v}
            onClick={() => onChange(v)}
            className={cx(
              "rounded-md px-2.5 py-1 text-xs font-medium transition",
              value === v ? "bg-slate-100 text-ink" : "text-muted hover:text-ink",
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
