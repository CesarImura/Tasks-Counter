import Link from "next/link";
import { Card, Dot, cx } from "@/components/ui";

/* One hue for every chart here. These are all single-series magnitude charts —
   ranked bars and a trend — so colour carries no identity and must not vary by
   rank. Identity comes from the row label and its client dot beside it.
   #4f46e5 passes the lightness band, chroma floor and 3:1 contrast against the
   white card surface. */
const SERIES = "#4f46e5";

export type BarDatum = {
  id: string;
  label: string;
  value: number;
  color?: string;
  href?: string;
};

export function RankedBars({
  title,
  subtitle,
  data,
  unit = "tasks",
  max: forcedMax,
}: {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  unit?: string;
  max?: number;
}) {
  const max = forcedMax ?? Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <Card className="p-5">
      <header className="mb-4">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </header>

      {data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Nothing in this period.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {data.map((d) => {
            const pct = (d.value / max) * 100;
            const share = total > 0 ? Math.round((d.value / total) * 100) : 0;
            // Past ~82% there is no room outside the bar for the number, so it
            // moves inside and switches to white. Never clipped either way.
            const inside = pct > 82;

            const row = (
              <div className="flex items-center gap-3">
                <span className="flex w-36 shrink-0 items-center gap-1.5 truncate text-sm text-ink">
                  {d.color && <Dot color={d.color} />}
                  <span className="truncate">{d.label}</span>
                </span>

                <div className="relative h-5 flex-1">
                  <div
                    className="h-full rounded-r-[4px]"
                    style={{
                      width: `${Math.max(pct, 1.5)}%`,
                      backgroundColor: SERIES,
                    }}
                  />
                  <span
                    className={cx(
                      "absolute top-1/2 -translate-y-1/2 text-xs font-medium tabular-nums",
                      inside ? "text-white" : "text-ink",
                    )}
                    style={
                      inside
                        ? { right: `${100 - Math.max(pct, 1.5)}%`, marginRight: 8 }
                        : { left: `${Math.max(pct, 1.5)}%`, marginLeft: 8 }
                    }
                  >
                    {d.value}
                  </span>
                </div>

                <span className="w-9 shrink-0 text-right text-xs text-muted tabular-nums">
                  {share}%
                </span>
              </div>
            );

            return (
              <li key={d.id}>
                {d.href ? (
                  <Link
                    href={d.href}
                    title={`${d.label} — ${d.value} ${unit} (${share}% of ${total})`}
                    className="block rounded-lg py-1 transition hover:bg-slate-50"
                  >
                    {row}
                  </Link>
                ) : (
                  <div
                    title={`${d.label} — ${d.value} ${unit} (${share}% of ${total})`}
                    className="py-1"
                  >
                    {row}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export type TrendPoint = {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
  href?: string;
};

export function TrendBars({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle?: string;
  data: TrendPoint[];
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.reduce(
    (best, d) => (d.value > best.value ? d : best),
    data[0],
  );

  return (
    <Card className="p-5">
      <header className="mb-4">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </header>

      {data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Nothing in this period.
        </p>
      ) : (
        <>
          <div className="flex h-40 items-end gap-[2px]">
            {data.map((d) => {
              const h = (d.value / max) * 100;
              const bar = (
                <div className="flex h-full w-full flex-col justify-end">
                  <div
                    className="w-full rounded-t-[4px]"
                    style={{
                      height: `${d.value === 0 ? 0 : Math.max(h, 2)}%`,
                      backgroundColor: SERIES,
                      maxWidth: 24,
                    }}
                  />
                </div>
              );

              return (
                <div
                  key={d.key}
                  className="group relative flex h-full flex-1 items-end justify-center"
                  title={`${d.label}${d.sublabel ? ` ${d.sublabel}` : ""} — ${d.value} ${d.value === 1 ? "task" : "tasks"}`}
                >
                  {d.href ? (
                    <Link href={d.href} className="flex h-full w-full items-end">
                      {bar}
                    </Link>
                  ) : (
                    bar
                  )}
                </div>
              );
            })}
          </div>

          {/* Hairline baseline, recessive — the only rule the chart needs. */}
          <div className="h-px w-full bg-line" />

          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>{data[0]?.label}</span>
            {peak && peak.value > 0 && (
              <span className="text-ink">
                peak {peak.label} · {peak.value}
              </span>
            )}
            <span>{data[data.length - 1]?.label}</span>
          </div>
        </>
      )}
    </Card>
  );
}

export function StatTile({
  label,
  value,
  hint,
  hero = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  hero?: boolean;
}) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={cx(
          "mt-1 font-semibold tracking-tight text-ink",
          hero ? "text-5xl" : "text-2xl",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}
