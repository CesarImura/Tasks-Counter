"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

export function NavLink({
  href,
  match,
  children,
}: {
  href: string;
  /** Highlight when the path starts with this instead of matching href exactly.
   *  The top-level Admin tab uses it so it stays lit across all admin pages. */
  match?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const target = match ?? href;
  const active = pathname === target || pathname.startsWith(`${target}/`);

  return (
    <Link
      href={href}
      className={cx(
        "rounded-lg px-3 py-1.5 text-sm font-medium transition",
        active
          ? "bg-slate-100 text-ink"
          : "text-muted hover:bg-slate-50 hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
