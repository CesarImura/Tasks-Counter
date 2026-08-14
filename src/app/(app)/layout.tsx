import Link from "next/link";
import { redirect } from "next/navigation";
import { getMe, countAdmins } from "@/lib/queries";
import { NavLink } from "@/components/NavLink";
import ClaimAdmin from "@/components/ClaimAdmin";
import { Banner } from "@/components/ui";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  if (!me) redirect("/login");

  const admins = await countAdmins();
  const isAdmin = me.role === "admin";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <span className="text-sm font-semibold tracking-tight">
            Tasks Counter
          </span>

          <nav className="flex items-center gap-1">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/day">Day</NavLink>
            <NavLink href="/week">Week</NavLink>
            <NavLink href="/month">Month</NavLink>
            {isAdmin && (
              <NavLink href="/admin/clients" match="/admin">
                Admin
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/account"
              className="hidden rounded-lg px-2.5 py-1.5 text-sm text-muted transition hover:bg-slate-100 hover:text-ink sm:inline"
            >
              {me.name || me.email}
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded-lg px-2.5 py-1.5 text-sm text-muted transition hover:bg-slate-100 hover:text-ink"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {admins === 0 && (
          <div className="mb-6">
            <Banner tone="warn">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  Nobody is an admin yet, so no one can add clients or
                  categories. As the person setting this up, claim it.
                </span>
                <ClaimAdmin />
              </div>
            </Banner>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
