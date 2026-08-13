import { redirect } from "next/navigation";
import { getMe } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const me = await getMe();

  // Supervisors come here to read, designers to log — send each somewhere useful.
  redirect(me?.role === "viewer" ? "/dashboard" : "/day");
}
