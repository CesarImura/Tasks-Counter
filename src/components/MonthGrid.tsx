import Link from "next/link";
import { Card } from "@/components/ui";
import {
  daysInMonth,
  formatWeekday,
  startOfMonth,
  todayISO,
} from "@/lib/dates";
import type { Entry } from "@/lib/types";

export default function MonthGrid({
  anchor,
  entries,
}: {
  anchor: string;
  entries: Entry[];
}) {
  const first = startOfMonth(anchor);
  const total = daysInMonth(anchor);
  const today = todayISO();

  const days = Array.from(
    { length: total },
    (_, i) => `${first.slice(0, 8)}${String(i + 1).padStart(2, "0")}`,
  );

  const counts = new Map<string, number>();
  for (const e of entries) {
    counts.set(e.work_date, (counts.get(e.work_date) ?? 0) + 1);
  }

  const busiest = Math.max(1, ...counts.values());

  // Monday-first: how many blank cells before day 1.
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7;

  const weekdayLabels = Array.from({ length: 7 }, (_, i) =>
    formatWeekday(`2024-01-0${i + 1}`),
  );

  return (
    <Card className="p-5">
      <div className="grid grid-cols-7 gap-1.5">
        {weekdayLabels.map((w) => (
          <div
            key={w}
            className="pb-1 text-center text-xs font-medium text-muted"
          >
            {w}
          </div>
        ))}

        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} />
        ))}

        {days.map((d) => {
          const n = counts.get(d) ?? 0;
          const intensity = n === 0 ? 0 : 0.12 + 0.68 * (n / busiest);
          return (
            <Link
              key={d}
              href={`/day?date=${d}`}
              className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition hover:border-accent ${
                d === today ? "border-accent" : "border-line"
              }`}
              style={{
                backgroundColor:
                  n > 0 ? `rgba(79, 70, 229, ${intensity})` : undefined,
                color: intensity > 0.45 ? "white" : undefined,
              }}
            >
              <span className="text-xs opacity-70">{Number(d.slice(8))}</span>
              {n > 0 && <span className="font-semibold">{n}</span>}
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

export function ClientCategoryMatrix({
  entries,
  metric,
}: {
  entries: Entry[];
  metric: "count" | "effort";
}) {
  const clients = new Map<string, string>();
  const categories = new Map<string, string>();
  const cells = new Map<string, number>();

  const value = (e: Entry) =>
    metric === "count" ? 1 : Number(e.effort?.weight ?? 0);

  for (const e of entries) {
    const c = e.client?.id ?? "?";
    const k = e.category?.id ?? "?";
    clients.set(c, e.client?.name ?? "Unknown");
    categories.set(k, e.category?.name ?? "Unknown");
    const key = `${c}|${k}`;
    cells.set(key, (cells.get(key) ?? 0) + value(e));
  }

  if (entries.length === 0) return null;

  const clientRows = [...clients.entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );
  const categoryCols = [...categories.entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );

  const rowTotal = (c: string) =>
    categoryCols.reduce((sum, [k]) => sum + (cells.get(`${c}|${k}`) ?? 0), 0);
  const colTotal = (k: string) =>
    clientRows.reduce((sum, [c]) => sum + (cells.get(`${c}|${k}`) ?? 0), 0);
  const grand = clientRows.reduce((s, [c]) => s + rowTotal(c), 0);

  return (
    <Card className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 border-b border-line bg-white px-4 py-3 text-left text-xs font-medium text-muted">
              Client
            </th>
            {categoryCols.map(([id, name]) => (
              <th
                key={id}
                className="border-b border-line px-3 py-3 text-center text-xs font-medium text-muted"
              >
                {name}
              </th>
            ))}
            <th className="border-b border-l border-line px-3 py-3 text-center text-xs font-medium text-ink">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {clientRows.map(([cid, cname]) => (
            <tr key={cid}>
              <th className="sticky left-0 z-10 border-b border-line bg-white px-4 py-2.5 text-left font-medium text-ink">
                {cname}
              </th>
              {categoryCols.map(([kid]) => {
                const v = cells.get(`${cid}|${kid}`) ?? 0;
                return (
                  <td
                    key={kid}
                    className={`border-b border-line px-3 py-2.5 text-center tabular-nums ${
                      v === 0 ? "text-slate-300" : "text-ink"
                    }`}
                  >
                    {v || "·"}
                  </td>
                );
              })}
              <td className="border-b border-l border-line px-3 py-2.5 text-center font-semibold tabular-nums">
                {rowTotal(cid)}
              </td>
            </tr>
          ))}
          <tr className="bg-slate-50">
            <th className="sticky left-0 z-10 bg-slate-50 px-4 py-2.5 text-left text-xs font-medium text-muted">
              Total
            </th>
            {categoryCols.map(([kid]) => (
              <td
                key={kid}
                className="px-3 py-2.5 text-center font-semibold tabular-nums"
              >
                {colTotal(kid)}
              </td>
            ))}
            <td className="border-l border-line px-3 py-2.5 text-center font-semibold tabular-nums">
              {grand}
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}
