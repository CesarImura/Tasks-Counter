"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; error?: string };

/** Only these two tables are editable through the admin screens.
 *  Whitelisted rather than interpolated so a table name can never be smuggled in. */
const TABLES = { clients: "clients", categories: "categories" } as const;
export type TaxonomyKind = keyof typeof TABLES;

function pathFor(kind: TaxonomyKind) {
  return `/admin/${kind}`;
}

function friendly(error: { code?: string; message: string }, kind: TaxonomyKind) {
  const noun = kind === "clients" ? "client" : "category";
  if (error.code === "23505") return `A ${noun} with that name already exists.`;
  if (error.code === "23503")
    return `That ${noun} has logged work against it, so it can't be deleted. Archive it instead.`;
  if (error.code === "42501")
    return "Only an admin can change this list.";
  return error.message;
}

export async function createTaxonomyItem(
  kind: TaxonomyKind,
  input: { name: string; color: string; code?: string },
): Promise<ActionResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required." };

  const supabase = await createClient();

  const { data: last } = await supabase
    .from(TABLES[kind])
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const row: Record<string, unknown> = {
    name,
    color: input.color,
    sort_order: (last?.sort_order ?? 0) + 1,
  };
  if (kind === "clients") row.code = input.code?.trim() || null;

  const { error } = await supabase.from(TABLES[kind]).insert(row);
  if (error) return { ok: false, error: friendly(error, kind) };

  revalidatePath(pathFor(kind));
  revalidatePath("/day");
  return { ok: true };
}

export async function updateTaxonomyItem(
  kind: TaxonomyKind,
  id: string,
  patch: { name?: string; color?: string; code?: string | null },
): Promise<ActionResult> {
  const row: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) return { ok: false, error: "Name is required." };
    row.name = name;
  }
  if (patch.color !== undefined) row.color = patch.color;
  if (kind === "clients" && patch.code !== undefined)
    row.code = patch.code?.trim() || null;

  if (Object.keys(row).length === 0) return { ok: true };

  const supabase = await createClient();
  const { error } = await supabase.from(TABLES[kind]).update(row).eq("id", id);
  if (error) return { ok: false, error: friendly(error, kind) };

  revalidatePath(pathFor(kind));
  revalidatePath("/day");
  return { ok: true };
}

/** Archive, never delete. The entry history keeps pointing at the row,
 *  so last quarter's report still reads the same next year. */
export async function setTaxonomyActive(
  kind: TaxonomyKind,
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from(TABLES[kind])
    .update({
      is_active: isActive,
      archived_at: isActive ? null : new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, error: friendly(error, kind) };

  revalidatePath(pathFor(kind));
  revalidatePath("/day");
  return { ok: true };
}

export async function moveTaxonomyItem(
  kind: TaxonomyKind,
  id: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const supabase = await createClient();

  const { data: rows, error: readError } = await supabase
    .from(TABLES[kind])
    .select("id, sort_order")
    .order("sort_order")
    .order("name");

  if (readError) return { ok: false, error: readError.message };
  if (!rows) return { ok: false, error: "Nothing to reorder." };

  const index = rows.findIndex((r) => r.id === id);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= rows.length) return { ok: true };

  // Rewrite the whole column. With a handful of rows this is cheaper than
  // reasoning about gaps, and it repairs any duplicate sort_order values.
  const reordered = [...rows];
  [reordered[index], reordered[swapWith]] = [
    reordered[swapWith],
    reordered[index],
  ];

  for (let i = 0; i < reordered.length; i++) {
    const { error } = await supabase
      .from(TABLES[kind])
      .update({ sort_order: i + 1 })
      .eq("id", reordered[i].id);
    if (error) return { ok: false, error: friendly(error, kind) };
  }

  revalidatePath(pathFor(kind));
  revalidatePath("/day");
  return { ok: true };
}
