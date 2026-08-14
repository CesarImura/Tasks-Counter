// Importing this file from a Client Component is a build error. The service
// role key bypasses every row-level security policy, so it must never be
// bundled into anything the browser downloads.
import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/** Admin client. Only used to create accounts without Supabase emailing anyone.
 *  Returns null when the key isn't configured, so callers can fail gracefully
 *  instead of crashing. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;

  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
