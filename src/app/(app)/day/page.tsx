import Link from "next/link";
import { getEntries, getMe, getTaxonomy, readFilters } from "@/lib/queries";
import { formatFullDay, isValidISO, todayISO } from "@/lib/dates";
import { PageHeader, cx } from "@/components/ui";
import DateNav from "@/components/DateNav";
import FilterBar from "@/components/FilterBar";
import DayBoard from "@/components/DayBoard";
import ReportExport from "@/components/ReportExport";
import { describeFilters } from "@/lib/report";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function DayPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const date = isValidISO(sp.date as string) ? (sp.date as string) : todayISO();
  const groupBy = sp.group === "client" ? "client" : "designer";
  const filters = readFilters(sp);

  const [me, taxonomy, entries] = await Promise.all([
    getMe(),
    getTaxonomy(),
    getEntries(date, date, filters),
  ]);

  if (!me) return null;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string" && k !== "group") params.set(k, v);
  }
  const hrefFor = (g: string) => {
    const next = new URLSearchParams(params);
    next.set("group", g);
    return `/day?${next.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Day"
        subtitle={formatFullDay(date)}
        actions={<DateNav date={date} step="day" label={formatFullDay(date)} />}
      />

      <div className="mb-4 flex gap-1 text-sm">
        {(["designer", "client"] as const).map((g) => (
          <Link
            key={g}
            href={hrefFor(g)}
            className={cx(
              "rounded-lg px-3 py-1.5 font-medium transition",
              groupBy === g
                ? "bg-slate-100 text-ink"
                : "text-muted hover:bg-slate-50 hover:text-ink",
            )}
          >
            By {g}
          </Link>
        ))}
      </div>

      <FilterBar taxonomy={taxonomy}>
        <ReportExport
          initialFrom={date}
          initialTo={date}
          initialEntries={entries}
          filters={filters}
          filterNote={describeFilters(filters, taxonomy)}
          defaultGroupBy={groupBy === "designer" ? "designer" : "client"}
        />
      </FilterBar>

      <DayBoard
        date={date}
        entries={entries}
        taxonomy={taxonomy}
        me={me}
        groupBy={groupBy}
      />
    </>
  );
}
