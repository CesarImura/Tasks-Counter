import type { Entry, Filters, Taxonomy } from "@/lib/types";

export type ReportGroupBy = "client" | "designer" | "category";
export type ReportDetail = "full" | "summary";

export const GROUP_LABELS: Record<ReportGroupBy, string> = {
  client: "client",
  designer: "designer",
  category: "category",
};

/** Turns the active filters into a phrase for the report header, so a
 *  supervisor can see the numbers are a slice and not the whole team. */
export function describeFilters(
  filters: Filters,
  taxonomy: Taxonomy,
): string | undefined {
  const parts: string[] = [];

  const client = taxonomy.clients.find((c) => c.id === filters.client);
  if (client) parts.push(client.name);

  const person = taxonomy.team.find((p) => p.id === filters.designer);
  if (person) parts.push(person.name || person.email);

  const category = taxonomy.categories.find((c) => c.id === filters.category);
  if (category) parts.push(category.name);

  return parts.length ? parts.join(" · ") : undefined;
}

/** WhatsApp renders *this* as bold. Plain hyphens and line breaks survive
 *  everywhere else (email, Slack, Notes), so the text stays readable even
 *  where the asterisks are not interpreted. */
function bold(s: string) {
  return `*${s}*`;
}

function groupKey(entry: Entry, by: ReportGroupBy): string {
  if (by === "client") return entry.client?.name ?? "Unknown client";
  if (by === "designer")
    return entry.user?.name || entry.user?.email || "Unknown designer";
  return entry.category?.name ?? "Uncategorised";
}

function tally(entries: Entry[], pick: (e: Entry) => string) {
  const counts = new Map<string, number>();
  for (const e of entries) {
    const k = pick(e);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
}

function entryLine(entry: Entry, by: ReportGroupBy): string {
  const parts: string[] = [entry.title];

  // Skip whatever dimension is already the heading — no point repeating it.
  if (by !== "client" && entry.client) parts.push(entry.client.name);
  if (by !== "category" && entry.category) parts.push(entry.category.name);
  if (by !== "designer" && entry.user)
    parts.push(entry.user.name || entry.user.email);
  if (entry.effort) parts.push(entry.effort.name);

  return `- ${parts.join(" · ")}`;
}

export function buildReport({
  periodLabel,
  entries,
  groupBy,
  detail,
  filterNote,
}: {
  periodLabel: string;
  entries: Entry[];
  groupBy: ReportGroupBy;
  detail: ReportDetail;
  filterNote?: string;
}): string {
  const lines: string[] = [];

  lines.push(bold(`Completed — ${periodLabel}`));

  const totalWeight = entries.reduce(
    (sum, e) => sum + Number(e.effort?.weight ?? 0),
    0,
  );

  const headline = [
    `${entries.length} ${entries.length === 1 ? "task" : "tasks"}`,
  ];
  if (totalWeight > 0) headline.push(`effort ${totalWeight}`);
  lines.push(headline.join(" · "));

  if (filterNote) lines.push(`Filtered: ${filterNote}`);

  if (entries.length === 0) {
    lines.push("");
    lines.push("Nothing logged for this period.");
    return lines.join("\n");
  }

  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const k = groupKey(e, groupBy);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(e);
  }

  const ordered = [...groups.entries()].sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
  );

  if (detail === "full") {
    for (const [name, rows] of ordered) {
      lines.push("");
      lines.push(`${bold(name)} (${rows.length})`);
      // Oldest first inside a group reads like a diary of the period.
      const sorted = [...rows].sort((a, b) =>
        a.work_date.localeCompare(b.work_date),
      );
      for (const row of sorted) lines.push(entryLine(row, groupBy));
    }
  } else {
    lines.push("");
    lines.push(bold(`By ${GROUP_LABELS[groupBy]}`));
    for (const [name, rows] of ordered) lines.push(`- ${name}: ${rows.length}`);

    if (groupBy !== "category") {
      const categories = tally(
        entries,
        (e) => e.category?.name ?? "Uncategorised",
      );
      lines.push("");
      lines.push(bold("By category"));
      for (const [name, n] of categories) lines.push(`- ${name}: ${n}`);
    }

    if (groupBy !== "designer") {
      const designers = tally(
        entries,
        (e) => e.user?.name || e.user?.email || "Unknown",
      );
      lines.push("");
      lines.push(bold("By designer"));
      for (const [name, n] of designers) lines.push(`- ${name}: ${n}`);
    }
  }

  const missingEffort = entries.filter((e) => !e.effort).length;
  if (totalWeight > 0 && missingEffort > 0) {
    lines.push("");
    lines.push(
      `Note: ${missingEffort} of ${entries.length} tasks have no effort set, so the effort total understates the work.`,
    );
  }

  return lines.join("\n");
}

/** A single client's changelog: dated sections, newest first. This is the shape
 *  you paste into a client thread, so it leads with the date rather than the
 *  client name that everyone in the thread already knows. */
export function buildChangelog({
  clientName,
  periodLabel,
  entries,
  formatDate,
}: {
  clientName: string;
  periodLabel: string;
  entries: Entry[];
  formatDate: (iso: string) => string;
}): string {
  const lines: string[] = [];

  lines.push(bold(`${clientName} — changelog`));
  lines.push(periodLabel);
  lines.push(
    `${entries.length} ${entries.length === 1 ? "task" : "tasks"} completed`,
  );

  const byDate = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!byDate.has(e.work_date)) byDate.set(e.work_date, []);
    byDate.get(e.work_date)!.push(e);
  }

  const dates = [...byDate.keys()].sort((a, b) => b.localeCompare(a));

  for (const date of dates) {
    lines.push("");
    lines.push(bold(formatDate(date)));
    for (const e of byDate.get(date)!) {
      const parts = [e.title];
      if (e.category) parts.push(e.category.name);
      if (e.user) parts.push(e.user.name || e.user.email);
      lines.push(`- ${parts.join(" · ")}`);
    }
  }

  return lines.join("\n");
}

export function reportFilename(periodLabel: string): string {
  const slug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `tasks-${slug || "report"}.txt`;
}
