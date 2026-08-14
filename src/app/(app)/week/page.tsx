import Link from "next/link";
import { getEntries, getTaxonomy, readFilters } from "@/lib/queries";
import {
  addDays,
  formatDay,
  isValidISO,
  rangeOfDays,
  startOfWeek,
  todayISO,
} from "@/lib/dates";
import { PageHeader, cx } from "@/components/ui";
import DateNav from "@/components/DateNav";
import FilterBar from "@/components/FilterBar";
import WeekGrid from "@/components/WeekGrid";
import ReportExport from "@/components/ReportExport";
import { describeFilters } from "@/lib/report";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function WeekPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const anchor = isValidISO(sp.date as string)
    ? (sp.date as string)
    : todayISO();
  const from = startOfWeek(anchor);
  const to = addDays(from, 6);
  const days = rangeOfDays(from, 7);
  const rowsBy = sp.rows === "client" ? "client" : "designer";
  const filters = readFilters(sp);

  const [taxonomy, entries] = await Promise.all([
    getTaxonomy(),
    getEntries(from, to, filters),
  ]);

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string" && k !== "rows") params.set(k, v);
  }
  const hrefFor = (r: string) => {
    const next = new URLSearchParams(params);
    next.set("rows", r);
    return `/week?${next.toString()}`;
  };

  const label = `${formatDay(from)} – ${formatDay(to)}`;

  return (
    <>
      <PageHeader
        title="Week"
        subtitle={`${entries.length} ${entries.length === 1 ? "entry" : "entries"} logged`}
        actions={<DateNav date={anchor} step="week" label={label} />}
      />

      <div className="mb-4 flex gap-1 text-sm">
        {(["designer", "client"] as const).map((r) => (
          <Link
            key={r}
            href={hrefFor(r)}
            className={cx(
              "rounded-lg px-3 py-1.5 font-medium transition",
              rowsBy === r
                ? "bg-slate-100 text-ink"
                : "text-muted hover:bg-slate-50 hover:text-ink",
            )}
          >
            Rows: {r}
          </Link>
        ))}
      </div>

      <FilterBar taxonomy={taxonomy}>
        <ReportExport
          initialFrom={from}
          initialTo={to}
          initialEntries={entries}
          filters={filters}
          filterNote={describeFilters(filters, taxonomy)}
          defaultGroupBy={rowsBy === "designer" ? "designer" : "client"}
        />
      </FilterBar>

      <WeekGrid
        days={days}
        entries={entries}
        taxonomy={taxonomy}
        rowsBy={rowsBy}
      />
    </>
  );
}
