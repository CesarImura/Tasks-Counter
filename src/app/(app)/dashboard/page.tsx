import { getEntries, getTaxonomy, readFilters } from "@/lib/queries";
import {
  daysBetween,
  daysInRange,
  endOfMonth,
  formatDay,
  isValidISO,
  startOfMonth,
  startOfWeek,
  todayISO,
} from "@/lib/dates";
import { describeFilters } from "@/lib/report";
import { PageHeader } from "@/components/ui";
import FilterBar from "@/components/FilterBar";
import RangePicker from "@/components/RangePicker";
import ReportExport from "@/components/ReportExport";
import ChangeLog from "@/components/ChangeLog";
import { RankedBars, StatTile, TrendBars, type BarDatum } from "@/components/charts";
import type { Entry } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

/** Daily columns get unreadable past about six weeks, so longer ranges roll
 *  up to weeks. The threshold is deliberate: a month always stays daily. */
const DAILY_LIMIT = 45;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const today = todayISO();

  const from = isValidISO(sp.from as string)
    ? (sp.from as string)
    : startOfMonth(today);
  const to = isValidISO(sp.to as string) ? (sp.to as string) : endOfMonth(today);
  const filters = readFilters(sp);

  const [taxonomy, entries] = await Promise.all([
    getTaxonomy(),
    getEntries(from, to, filters),
  ]);

  const periodLabel = `${formatDay(from)} – ${formatDay(to)}`;
  const span = Math.max(1, daysBetween(from, to));

  const keep = (params: Record<string, string>) => {
    const next = new URLSearchParams();
    next.set("from", from);
    next.set("to", to);
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === "string" && k !== "from" && k !== "to") next.set(k, v);
    }
    for (const [k, v] of Object.entries(params)) next.set(k, v);
    return `/dashboard?${next.toString()}`;
  };

  const rank = (
    pick: (e: Entry) => { id: string; label: string; color?: string } | null,
    param: string,
  ): BarDatum[] => {
    const map = new Map<string, BarDatum>();
    for (const e of entries) {
      const key = pick(e);
      if (!key) continue;
      const existing = map.get(key.id);
      if (existing) existing.value += 1;
      else
        map.set(key.id, {
          id: key.id,
          label: key.label,
          color: key.color,
          value: 1,
          href: keep({ [param]: key.id }),
        });
    }
    return [...map.values()].sort(
      (a, b) => b.value - a.value || a.label.localeCompare(b.label),
    );
  };

  const byClient = rank(
    (e) =>
      e.client
        ? { id: e.client.id, label: e.client.name, color: e.client.color }
        : null,
    "client",
  );
  const byCategory = rank(
    (e) =>
      e.category
        ? { id: e.category.id, label: e.category.name, color: e.category.color }
        : null,
    "category",
  );
  const byDesigner = rank(
    (e) =>
      e.user
        ? { id: e.user.id, label: e.user.name || e.user.email }
        : null,
    "designer",
  );

  // Trend
  const counts = new Map<string, number>();
  for (const e of entries)
    counts.set(e.work_date, (counts.get(e.work_date) ?? 0) + 1);

  const days = daysInRange(from, to);
  const trend =
    span <= DAILY_LIMIT
      ? days.map((d) => ({
          key: d,
          label: formatDay(d),
          value: counts.get(d) ?? 0,
          href: `/day?date=${d}`,
        }))
      : rollUpWeeks(days, counts);

  const activeDays = [...counts.values()].filter((n) => n > 0).length;
  const perActiveDay = activeDays > 0 ? entries.length / activeDays : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${periodLabel} · ${entries.length} ${entries.length === 1 ? "task" : "tasks"} completed`}
        actions={<RangePicker from={from} to={to} />}
      />

      <FilterBar taxonomy={taxonomy}>
        <ReportExport
          initialFrom={from}
          initialTo={to}
          initialEntries={entries}
          filters={filters}
          filterNote={describeFilters(filters, taxonomy)}
        />
      </FilterBar>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          hero
          label="Tasks completed"
          value={entries.length.toLocaleString()}
          hint={periodLabel}
        />
        <StatTile
          label="Clients worked on"
          value={byClient.length}
          hint={
            byClient[0]
              ? `${byClient[0].label} leads with ${byClient[0].value}`
              : undefined
          }
        />
        <StatTile
          label="Designers logging"
          value={byDesigner.length}
          hint={`of ${taxonomy.team.filter((p) => p.role !== "viewer").length} on the team`}
        />
        <StatTile
          label="Tasks per active day"
          value={perActiveDay ? perActiveDay.toFixed(1) : "0"}
          hint={`${activeDays} ${activeDays === 1 ? "day" : "days"} with work logged`}
        />
      </section>

      <section className="mt-4">
        <TrendBars
          title="Output over time"
          subtitle={
            span <= DAILY_LIMIT
              ? "Tasks completed per day"
              : "Tasks completed per week"
          }
          data={trend}
        />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <RankedBars
          title="Where the work went"
          subtitle="Tasks per client — click a bar to filter"
          data={byClient}
        />
        <RankedBars
          title="What kind of work"
          subtitle="Tasks per category"
          data={byCategory}
        />
        <RankedBars
          title="Who did it"
          subtitle="Tasks per designer"
          data={byDesigner}
        />
      </section>

      <section className="mt-10">
        <div className="mb-3">
          <h2 className="text-lg font-semibold tracking-tight">Changelog</h2>
          <p className="text-sm text-muted">
            Everything finished in this period, by client and date. Each client
            has a Copy button that produces a message you can paste straight
            into a thread.
          </p>
        </div>
        <ChangeLog entries={entries} periodLabel={periodLabel} />
      </section>
    </>
  );
}

function rollUpWeeks(days: string[], counts: Map<string, number>) {
  const weeks = new Map<string, number>();
  for (const d of days) {
    const w = startOfWeek(d);
    weeks.set(w, (weeks.get(w) ?? 0) + (counts.get(d) ?? 0));
  }
  return [...weeks.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, value]) => ({
      key: week,
      label: formatDay(week),
      sublabel: "week of",
      value,
      href: `/week?date=${week}`,
    }));
}
