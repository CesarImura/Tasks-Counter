import { redirect } from "next/navigation";
import { getMe } from "@/lib/queries";
import AccountForm from "@/components/AccountForm";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const ROLE_TEXT: Record<string, string> = {
  admin: "Admin — you manage clients, categories and the team.",
  designer: "Designer — you log your own work and can see everyone's.",
  viewer: "Viewer — read-only access to the reports.",
};

export default async function AccountPage() {
  const me = await getMe();
  if (!me) redirect("/login");

  return (
    <>
      <PageHeader
        title="Account"
        subtitle={`${me.email} · ${ROLE_TEXT[me.role] ?? me.role}`}
      />
      <AccountForm me={me} />
    </>
  );
}
