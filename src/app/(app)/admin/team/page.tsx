import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/queries";
import TeamManager from "@/components/TeamManager";
import { Banner, PageHeader } from "@/components/ui";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const me = await getMe();
  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("id, email, name, role, is_active")
    .order("name");

  return (
    <>
      <PageHeader
        title="Team"
        subtitle="Roles and access for everyone who has signed in."
      />

      <div className="mb-6">
        <Banner>
          <strong>To add someone:</strong> send them the app link and have them
          sign in once with their work email. They appear in this list
          automatically as a Designer — then set them to Viewer if they&apos;re a
          supervisor. There is no invite to send and no password to create.
        </Banner>
      </div>

      <TeamManager people={(data ?? []) as Profile[]} meId={me?.id ?? ""} />
    </>
  );
}
