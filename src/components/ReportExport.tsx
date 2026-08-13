"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildReport,
  reportFilename,
  type ReportDetail,
  type ReportGroupBy,
} from "@/lib/report";
import { Button, cx } from "@/components/ui";
import type { Entry } from "@/lib/types";

export default function ReportExport({
  periodLabel,
  entries,
  filterNote,
  defaultGroupBy = "client",
}: {
  periodLabel: string;
  entries: Entry[];
  filterNote?: string;
  defaultGroupBy?: ReportGroupBy;
}) {
  const [open, setOpen] = useState(false);
  const [groupBy, setGroupBy] = useState<ReportGroupBy>(defaultGroupBy);
  const [detail, setDetail] = useState<ReportDetail>("full");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const text = useMemo(
    () => buildReport({ periodLabel, entries, groupBy, detail, filterNote }),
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

  async function copy() {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access needs a secure context. If it's blocked, the
      // textarea is still selectable by hand.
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
              <div className="flex flex-wrap items-center gap-4">
                <Toggle
                  label="Group by"
                  value={groupBy}
                  onChange={(v) => setGroupBy(v as ReportGroupBy)}
                  options={[
                    ["client", "Client"],
                    ["designer", "Designer"],
                    ["category", "Category"],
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

              <textarea
                readOnly
                value={text}
                onFocus={(e) => e.currentTarget.select()}
                className="field h-72 resize-y font-mono text-xs leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={copy}>
                  {copied ? "Copied" : "Copy for WhatsApp"}
                </Button>
                <Button variant="secondary" onClick={download}>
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

              <p className="text-xs text-muted">
                The <code>*asterisks*</code> turn into bold when pasted into
                WhatsApp. Anywhere else they stay as plain characters, which is
                harmless.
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
              value === v
                ? "bg-slate-100 text-ink"
                : "text-muted hover:text-ink",
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
