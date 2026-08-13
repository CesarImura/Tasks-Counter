"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cx } from "@/components/ui";
import {
  addDays,
  addMonths,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  todayISO,
} from "@/lib/dates";

export type Preset = { key: string; label: string; from: string; to: string };

export function presets(today = todayISO()): Preset[] {
  const lastMonthAnchor = addMonths(today, -1);
  return [
    {
      key: "week",
      label: "This week",
      from: startOfWeek(today),
      to: addDays(startOfWeek(today), 6),
    },
    {
      key: "month",
      label: "This month",
      from: startOfMonth(today),
      to: endOfMonth(today),
    },
    {
      key: "last-month",
      label: "Last month",
      from: startOfMonth(lastMonthAnchor),
      to: endOfMonth(lastMonthAnchor),
    },
    { key: "30", label: "Last 30 days", from: addDays(today, -29), to: today },
    { key: "90", label: "Last 90 days", from: addDays(today, -89), to: today },
  ];
}

export default function RangePicker({
  from,
  to,
}: {
  from: string;
  to: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function go(nextFrom: string, nextTo: string) {
    const next = new URLSearchParams(params.toString());
    next.set("from", nextFrom);
    next.set("to", nextTo);
    router.push(`${pathname}?${next.toString()}`);
  }

  const options = presets();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-white p-0.5">
        {options.map((p) => {
          const active = p.from === from && p.to === to;
          return (
            <button
              key={p.key}
              onClick={() => go(p.from, p.to)}
              className={cx(
                "rounded-md px-2.5 py-1 text-xs font-medium transition",
                active
                  ? "bg-slate-100 text-ink"
                  : "text-muted hover:text-ink",
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="date"
          value={from}
          max={to}
          aria-label="From"
          onChange={(e) => e.target.value && go(e.target.value, to)}
          className="field-inline"
        />
        <span className="text-xs text-muted">to</span>
        <input
          type="date"
          value={to}
          min={from}
          aria-label="To"
          onChange={(e) => e.target.value && go(from, e.target.value)}
          className="field-inline"
        />
      </div>
    </div>
  );
}
