import { redirect } from "next/navigation";
import { getMe } from "@/lib/queries";
import { NavLink } from "@/components/NavLink";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.role !== "admin") redirect("/day");

  return (
    <div>
      <nav className="mb-6 flex gap-1 border-b border-line pb-3">
        <NavLink href="/admin/clients">Clients</NavLink>
        <NavLink href="/admin/categories">Categories</NavLink>
        <NavLink href="/admin/team">Team</NavLink>
      </nav>
      {children}
    </div>
  );
}
