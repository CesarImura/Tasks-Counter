import { createClient } from "@/lib/supabase/server";
import TaxonomyManager, {
  type TaxonomyRow,
} from "@/components/TaxonomyManager";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  const supabase = await createClient();

  const [{ data: rows }, { data: entries }] = await Promise.all([
    supabase
      .from("clients")
      .select("id, name, code, color, sort_order, is_active")
      .order("sort_order")
      .order("name"),
    supabase.from("entries").select("client_id"),
  ]);

  const usage: Record<string, number> = {};
  for (const e of entries ?? []) {
    usage[e.client_id] = (usage[e.client_id] ?? 0) + 1;
  }

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle="Add them one at a time. Archiving hides a client from the logging form without touching a single past entry."
      />
      <TaxonomyManager
        kind="clients"
        rows={(rows ?? []) as TaxonomyRow[]}
        usage={usage}
        withCode
      />
    </>
  );
}
