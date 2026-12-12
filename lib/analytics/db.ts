/** Server only: the Supabase client for website statistics. Never import from a client component. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/** null when the site has no database configured: statistics are then skipped. */
export function statsDb(): SupabaseClient | null {
    if (client !== undefined) return client;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
    return client;
}

/** Keeps preview and local traffic apart from the real numbers. */
export const statsEnv = () => process.env.VERCEL_ENV ?? "development";

/** Today as YYYY-MM-DD in Philippine time, where the team is. */
export const statsDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
