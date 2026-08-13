import { createClient } from "@/lib/supabase/server";
import type { Entry, Filters, Profile, Taxonomy } from "@/lib/types";

/** entries has two foreign keys into profiles (user_id and created_by),
 *  so the join has to name the constraint or Postgrest cannot guess. */
export const ENTRY_SELECT = `
  id, work_date, title, notes, links,
  user_id, client_id, category_id, effort_id,
  user:profiles!entries_user_id_fkey (id, name, email),
  client:clients (id, name, color),
  category:categories (id, name, color),
  effort:effort_levels (id, name, weight)
`;

export async function getMe(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, name, role, is_active")
    .eq("id", user.id)
    .single();

  return (data as Profile) ?? null;
}

export async function countAdmins(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin")
    .eq("is_active", true);
  return count ?? 0;
}

export async function getTaxonomy(includeArchived = false): Promise<Taxonomy> {
  const supabase = await createClient();

  const clientsQuery = supabase
    .from("clients")
    .select("id, name, code, color, sort_order, is_active")
    .order("sort_order")
    .order("name");

  const categoriesQuery = supabase
    .from("categories")
    .select("id, name, color, sort_order, is_active")
    .order("sort_order")
    .order("name");

  const [clients, categories, efforts, team] = await Promise.all([
    includeArchived ? clientsQuery : clientsQuery.eq("is_active", true),
    includeArchived ? categoriesQuery : categoriesQuery.eq("is_active", true),
    supabase
      .from("effort_levels")
      .select("id, name, weight, sort_order")
      .order("sort_order"),
    supabase
      .from("profiles")
      .select("id, email, name, role, is_active")
      .order("name"),
  ]);

  return {
    clients: clients.data ?? [],
    categories: categories.data ?? [],
    efforts: efforts.data ?? [],
    team: (team.data ?? []).filter((p) => includeArchived || p.is_active),
  } as Taxonomy;
}

export async function getEntries(
  from: string,
  to: string,
  filters: Filters = {},
): Promise<Entry[]> {
  const supabase = await createClient();

  let query = supabase
    .from("entries")
    .select(ENTRY_SELECT)
    .gte("work_date", from)
    .lte("work_date", to)
    .order("work_date", { ascending: false })
    .order("created_at", { ascending: true });

  if (filters.client) query = query.eq("client_id", filters.client);
  if (filters.designer) query = query.eq("user_id", filters.designer);
  if (filters.category) query = query.eq("category_id", filters.category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []) as unknown as Entry[];
}

export function readFilters(
  sp: Record<string, string | string[] | undefined>,
): Filters {
  const one = (v: string | string[] | undefined) =>
    typeof v === "string" && v.length > 0 ? v : undefined;
  return {
    client: one(sp.client),
    designer: one(sp.designer),
    category: one(sp.category),
  };
}
