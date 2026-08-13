import Link from "next/link";
import { Card, Dot } from "@/components/ui";
import { formatDay, formatWeekday, todayISO } from "@/lib/dates";
import type { Entry, Taxonomy } from "@/lib/types";

export default function WeekGrid({
  days,
  entries,
  taxonomy,
  rowsBy,
}: {
  days: string[];
  entries: Entry[];
  taxonomy: Taxonomy;
  rowsBy: "designer" | "client";
}) {
  const today = todayISO();

  const rows =
    rowsBy === "designer"
      ? taxonomy.team
          .filter((p) => p.role !== "viewer")
          .map((p) => ({ id: p.id, label: p.name || p.email, color: undefined as string | undefined }))
      : taxonomy.clients.map((c) => ({
          id: c.id,
          label: c.name,
          color: c.color as string | undefined,
        }));

  const keyOf = (e: Entry) =>
    rowsBy === "designer" ? e.user_id : e.client_id;

  // Anyone with entries but no matching row (archived client, deactivated
  // designer) still needs a row, or their work would silently vanish.
  const known = new Set(rows.map((r) => r.id));
  for (const e of entries) {
    const id = keyOf(e);
    if (!known.has(id)) {
      known.add(id);
      rows.push({
        id,
        label:
          rowsBy === "designer"
            ? `${e.user?.name || e.user?.email || "Unknown"} (inactive)`
            : `${e.client?.name ?? "Unknown"} (archived)`,
        color: rowsBy === "client" ? e.client?.color : undefined,
      });
    }
  }

  const cell = (rowId: string, day: string) =>
    entries.filter((e) => keyOf(e) === rowId && e.work_date === day);

  const activeRows = rows.filter((r) =>
    entries.some((e) => keyOf(e) === r.id),
  );
  const display = activeRows.length > 0 ? activeRows : rows;

  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-4xl border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 w-44 border-b border-line bg-white px-4 py-3 text-left text-xs font-medium text-muted">
              {rowsBy === "designer" ? "Designer" : "Client"}
            </th>
            {days.map((d) => (
              <th
                key={d}
                className={`border-b border-line px-2 py-3 text-center text-xs font-medium ${
                  d === today ? "text-accent" : "text-muted"
                }`}
              >
                <div>{formatWeekday(d)}</div>
                <div className="font-normal">{formatDay(d)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {display.map((row) => (
            <tr key={row.id} className="align-top">
              <th className="sticky left-0 z-10 border-b border-line bg-white px-4 py-3 text-left font-medium text-ink">
                <span className="flex items-center gap-2">
                  {row.color && <Dot color={row.color} />}
                  <span className="truncate">{row.label}</span>
                </span>
              </th>

              {days.map((d) => {
                const items = cell(row.id, d);
                return (
                  <td
                    key={d}
                    className={`border-b border-l border-line px-1.5 py-2 ${
                      d === today ? "bg-indigo-50/40" : ""
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      {items.map((e) => (
                        <Link
                          key={e.id}
                          href={`/day?date=${d}`}
                          title={`${e.title} — ${e.client?.name ?? ""} · ${e.category?.name ?? ""}${e.effort ? ` · ${e.effort.name}` : ""}`}
                          className="block truncate rounded-md px-1.5 py-1 text-xs transition hover:brightness-95"
                          style={{
                            backgroundColor: `${
                              rowsBy === "designer"
                                ? (e.client?.color ?? "#64748b")
                                : (e.category?.color ?? "#64748b")
                            }1a`,
                            color:
                              rowsBy === "designer"
                                ? (e.client?.color ?? "#64748b")
                                : (e.category?.color ?? "#64748b"),
                          }}
                        >
                          {e.title}
                        </Link>
                      ))}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}

          {display.length === 0 && (
            <tr>
              <td
                colSpan={days.length + 1}
                className="px-4 py-12 text-center text-sm text-muted"
              >
                Nothing logged this week.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </Card>
  );
}
