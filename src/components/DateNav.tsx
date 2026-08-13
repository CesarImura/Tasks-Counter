"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui";
import { addDays, addMonths, todayISO } from "@/lib/dates";

export default function DateNav({
  date,
  step,
  label,
}: {
  date: string;
  step: "day" | "week" | "month";
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function go(to: string) {
    const next = new URLSearchParams(params.toString());
    next.set("date", to);
    router.push(`${pathname}?${next.toString()}`);
  }

  function shift(direction: -1 | 1) {
    if (step === "month") return go(addMonths(date, direction));
    return go(addDays(date, direction * (step === "week" ? 7 : 1)));
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        className="px-2.5"
        aria-label="Previous"
        onClick={() => shift(-1)}
      >
        ←
      </Button>
      <span className="min-w-52 text-center text-sm font-medium text-ink">
        {label}
      </span>
      <Button
        variant="secondary"
        className="px-2.5"
        aria-label="Next"
        onClick={() => shift(1)}
      >
        →
      </Button>
      <Button variant="ghost" className="text-xs" onClick={() => go(todayISO())}>
        Today
      </Button>
    </div>
  );
}
