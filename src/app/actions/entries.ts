"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { EntryLink } from "@/lib/types";

export type ActionResult = { ok: boolean; error?: string };

export type EntryInput = {
  work_date: string;
  user_id: string;
  client_id: string;
  category_id: string;
  effort_id: string | null;
  title: string;
  notes: string;
  links: EntryLink[];
};

function revalidateViews() {
  revalidatePath("/day");
  revalidatePath("/week");
  revalidatePath("/month");
}

function cleanLinks(links: EntryLink[]): EntryLink[] {
  return links
    .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
    .filter((l) => l.url.length > 0)
    .map((l) => ({ label: l.label || "Link", url: l.url }));
}

function validate(input: EntryInput): string | null {
  if (!input.title.trim()) return "Give the task a short title.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.work_date)) return "Pick a valid date.";
  if (!input.client_id) return "Pick a client.";
  if (!input.category_id) return "Pick a category.";
  return null;
}

export async function createEntry(input: EntryInput): Promise<ActionResult> {
  const problem = validate(input);
  if (problem) return { ok: false, error: problem };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const { error } = await supabase.from("entries").insert({
    work_date: input.work_date,
    user_id: input.user_id || user.id,
    client_id: input.client_id,
    category_id: input.category_id,
    effort_id: input.effort_id,
    title: input.title.trim(),
    notes: input.notes.trim() || null,
    links: cleanLinks(input.links),
    created_by: user.id,
  });

  if (error) {
    if (error.code === "42501")
      return {
        ok: false,
        error: "Your account is read-only, so it can't log work.",
      };
    return { ok: false, error: error.message };
  }

  revalidateViews();
  return { ok: true };
}

export async function updateEntry(
  id: string,
  input: EntryInput,
): Promise<ActionResult> {
  const problem = validate(input);
  if (problem) return { ok: false, error: problem };

  const supabase = await createClient();
  const { error } = await supabase
    .from("entries")
    .update({
      work_date: input.work_date,
      user_id: input.user_id,
      client_id: input.client_id,
      category_id: input.category_id,
      effort_id: input.effort_id,
      title: input.title.trim(),
      notes: input.notes.trim() || null,
      links: cleanLinks(input.links),
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidateViews();
  return { ok: true };
}

export async function deleteEntry(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("entries").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidateViews();
  return { ok: true };
}

/** Copies a person's entries from the most recent day they logged onto `target`.
 *  Useful when a run of similar work repeats day to day. */
export async function repeatPreviousDay(
  target: string,
): Promise<ActionResult & { copied?: number }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in." };

  const { data: previous, error: readError } = await supabase
    .from("entries")
    .select("work_date")
    .eq("user_id", user.id)
    .lt("work_date", target)
    .order("work_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (readError) return { ok: false, error: readError.message };
  if (!previous) return { ok: false, error: "Nothing earlier to copy from." };

  const { data: rows, error: rowsError } = await supabase
    .from("entries")
    .select("client_id, category_id, effort_id, title, notes, links")
    .eq("user_id", user.id)
    .eq("work_date", previous.work_date);

  if (rowsError) return { ok: false, error: rowsError.message };
  if (!rows?.length)
    return { ok: false, error: "Nothing earlier to copy from." };

  const { error } = await supabase.from("entries").insert(
    rows.map((r) => ({
      ...r,
      work_date: target,
      user_id: user.id,
      created_by: user.id,
    })),
  );

  if (error) return { ok: false, error: error.message };

  revalidateViews();
  return { ok: true, copied: rows.length };
}
