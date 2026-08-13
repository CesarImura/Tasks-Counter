"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Taxonomy } from "@/lib/types";

const KEYS = ["client", "designer", "category"] as const;

export default function FilterBar({
  taxonomy,
  children,
}: {
  taxonomy: Taxonomy;
  /** Right-aligned slot — the report export button lives here. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  function clearAll() {
    const next = new URLSearchParams(params.toString());
    KEYS.forEach((k) => next.delete(k));
    router.push(`${pathname}?${next.toString()}`);
  }

  const activeCount = KEYS.filter((k) => params.get(k)).length;

  const selects = [
    {
      key: "client",
      all: "All clients",
      options: taxonomy.clients.map((c) => [c.id, c.name] as const),
    },
    {
      key: "designer",
      all: "All designers",
      options: taxonomy.team.map((p) => [p.id, p.name || p.email] as const),
    },
    {
      key: "category",
      all: "All categories",
      options: taxonomy.categories.map((c) => [c.id, c.name] as const),
    },
  ];

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {selects.map((s) => {
        const value = params.get(s.key) ?? "";
        return (
          <select
            key={s.key}
            className="field-inline"
            data-active={value ? "true" : "false"}
            value={value}
            aria-label={s.all}
            onChange={(e) => setParam(s.key, e.target.value)}
          >
            <option value="">{s.all}</option>
            {s.options.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        );
      })}

      {activeCount > 0 && (
        <button
          onClick={clearAll}
          className="rounded-lg px-2 py-1.5 text-sm text-muted transition hover:bg-slate-100 hover:text-ink"
        >
          Clear {activeCount}
        </button>
      )}

      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
