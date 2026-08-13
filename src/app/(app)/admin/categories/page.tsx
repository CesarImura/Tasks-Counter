import { createClient } from "@/lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyRow,
} from "@/components/TaxonomyManager";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();

  const [{ data: rows }, { data: entries }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, color, sort_order, is_active")
      .order("sort_order")
      .order("name"),
    supabase.from("entries").select("category_id"),
  ]);

  const usage: Record<string, number> = {};
  for (const e of entries ?? []) {
    usage[e.category_id] = (usage[e.category_id] ?? 0) + 1;
  }

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="This list is your reporting taxonomy — every chart groups by it. Aim for 8 to 12: too few and everything looks alike, too many and the charts turn to confetti."
      />
      <TaxonomyManager
        kind="categories"
        rows={(rows ?? []) as TaxonomyRow[]}
        usage={usage}
      />
    </>
  );
}
