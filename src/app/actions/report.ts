"use server";

import { getEntries } from "@/lib/queries";
import { isValidISO } from "@/lib/dates";
import type { Entry, Filters } from "@/lib/types";

/** Lets the export dialog change its own date range without navigating the
 *  page. Reads through the signed-in user's client, so row-level security
 *  applies exactly as it does everywhere else. */
export async function fetchReportEntries(
  from: string,
  to: string,
  filters: Filters,
): Promise<{ ok: boolean; entries?: Entry[]; error?: string }> {
  if (!isValidISO(from) || !isValidISO(to))
    return { ok: false, error: "Pick two valid dates." };

  if (from > to) return { ok: false, error: "The start date is after the end." };

  try {
    const entries = await getEntries(from, to, filters);
    return { ok: true, entries };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not load entries.",
    };
  }
}
