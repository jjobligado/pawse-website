/** Server only: reads the dashboard's numbers. */
import { statsDay, statsDb } from "./db";

export type Row = { kind?: string; label: string; value: number; clicked?: number };
export type Report = {
    totals: Record<
        | "visits"
        | "lite_visits"
        | "page_views"
        | "clicking_visits"
        | "download_clicks"
        | "reached_download"
        | "contact_sent"
        | "contact_failed",
        number
    >;
    daily: { day: string; visits: number; clicks: number }[];
    traffic: Required<Row>[];
    actions: Row[];
    vitals: { metric: string; device: string; samples: number; p75: number }[];
    assets: { asset: string; value: number }[];
    download_history: { day: string; value: number }[];
    links: { asset: string; status: number; day: string }[];
    notes: { id: number; day: string; text: string }[];
};

export const RANGES = { today: 1, "7": 7, "30": 30, "90": 90 } as const;
export const ENVS = ["production", "preview", "development"] as const;

export type Query = { env: string; range: string; from: string; to: string; previousFrom: string; previousTo: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const shift = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);

/** Reads the range and environment from the address; anything odd falls back to the default. */
export function parseQuery(params: Record<string, string | string[] | undefined>): Query {
    const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
    const env = (ENVS as readonly string[]).includes(one("env")) ? one("env") : "production";
    const valid = (d: string) => DATE.test(d) && !Number.isNaN(Date.parse(d));
    let from = one("from");
    let to = one("to");
    let range = "custom";
    if (!valid(from) || !valid(to) || from > to || Date.parse(to) - Date.parse(from) > 400 * 86_400_000) {
        range = Object.hasOwn(RANGES, one("range")) ? one("range") : "7";
        to = statsDay();
        from = shift(to, 1 - RANGES[range as keyof typeof RANGES]);
    }
    const length = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
    return { env, range, from, to, previousFrom: shift(from, -length), previousTo: shift(from, -1) };
}

export async function getReport(env: string, from: string, to: string): Promise<Report> {
    const db = statsDb();
    if (!db) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are not set.");
    const { data, error } = await db.rpc("stats_report", { p_env: env, p_from: from, p_to: to });
    if (error) throw new Error(error.message);
    return data as Report;
}
