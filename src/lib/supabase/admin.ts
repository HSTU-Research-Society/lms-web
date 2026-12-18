import { createClient } from "@supabase/supabase-js";

// Service-role client strictly for server-side webhooks (Google Forms & Telegram).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
