import Link from "next/link";
import { getEntries, getTaxonomy, readFilters } from "@/lib/queries";
import {
  endOfMonth,
  formatMonth,
  isValidISO,
  startOfMonth,
  todayISO,
} from "@/lib/dates";
import { PageHeader, cx } from "@/components/ui";
import DateNav from "@/components/DateNav";
import FilterBar from "@/components/FilterBar";
import MonthGrid, { ClientCategoryMatrix } from "@/components/MonthGrid";
import ReportExport from "@/components/ReportExport";
import { describeFilters } from "@/lib/report";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function MonthPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const anchor = isValidISO(sp.date as string)
    ? (sp.date as string)
    : todayISO();
  const from = startOfMonth(anchor);
  const to = endOfMonth(anchor);
  const metric = sp.metric === "effort" ? "effort" : "count";
  const filters = readFilters(sp);

  const [taxonomy, entries] = await Promise.all([
    getTaxonomy(),
    getEntries(from, to, filters),
  ]);

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string" && k !== "metric") params.set(k, v);
  }
  const hrefFor = (m: string) => {
    const next = new URLSearchParams(params);
    next.set("metric", m);
    return `/month?${next.toString()}`;
  };

  const unweighted = entries.filter((e) => !e.effort).length;

  return (
    <>
      <PageHeader
        title="Month"
        subtitle={`${entries.length} ${entries.length === 1 ? "entry" : "entries"} in ${formatMonth(anchor)}`}
        actions={
          <DateNav date={anchor} step="month" label={formatMonth(anchor)} />
        }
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

      <MonthGrid anchor={anchor} entries={entries} />

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Client × category
            </h2>
            <p className="text-sm text-muted">
              {metric === "count"
                ? "Number of entries. Treats a two-day brand system the same as a ten-minute resize."
                : "Effort weight (S=1, M=3, L=8). Closer to where the work actually went."}
            </p>
          </div>

          <div className="flex gap-1 text-sm">
            {(
              [
                ["count", "Count"],
                ["effort", "Effort"],
              ] as const
            ).map(([m, label]) => (
              <Link
                key={m}
                href={hrefFor(m)}
                className={cx(
                  "rounded-lg px-3 py-1.5 font-medium transition",
                  metric === m
                    ? "bg-slate-100 text-ink"
                    : "text-muted hover:bg-slate-50 hover:text-ink",
                )}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {metric === "effort" && unweighted > 0 && (
          <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
            {unweighted} of {entries.length} entries have no effort set, so they
            count as zero here. Worth knowing before this number reaches a
            supervisor.
          </p>
        )}

        <ClientCategoryMatrix entries={entries} metric={metric} />
      </section>
    </>
  );
}
