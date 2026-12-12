/** Server only: checks what the browser sent and stores it. */
import { createHash } from "node:crypto";
import { statsDay, statsDb, statsEnv } from "./db";
import { EVENTS, VITALS, type EventName } from "./events";

const MAX_ITEMS = 40;
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|curl|wget|python|node-fetch/i;

const text = (v: unknown, max = 120) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, MAX_ITEMS) : []) as Record<string, unknown>[];

function cleanEvents(input: unknown) {
    return list(input).flatMap((e) => {
        const name = e?.name as EventName;
        if (!Object.hasOwn(EVENTS, name)) return [];
        const sent = (e.props ?? {}) as Record<string, unknown>;
        const props: Record<string, string> = {};
        for (const key of EVENTS[name]) {
            const value = text(sent[key]);
            if (value) props[key] = value;
        }
        return [{ name, props }];
    });
}

function cleanVitals(input: unknown) {
    return list(input).flatMap((v) => {
        const metric = v?.metric as string;
        const value = v?.value;
        if (!VITALS.includes(metric) || typeof value !== "number" || !Number.isFinite(value) || value < 0) return [];
        return [{ metric, value, path: text(v.path) }];
    });
}

function deviceOf(ua: string) {
    if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) return "tablet";
    return /mobi|iphone|ipod|android/i.test(ua) ? "mobile" : "desktop";
}

function osOf(ua: string) {
    if (/android/i.test(ua)) return "android";
    if (/iphone|ipad|ipod/i.test(ua)) return "ios";
    if (/windows/i.test(ua)) return "windows";
    if (/mac os/i.test(ua)) return "mac";
    return /linux|cros/i.test(ua) ? "linux" : "other";
}

let salt: { day: string; value: string } | null = null;

export async function recordBatch(body: Record<string, unknown>, headers: Headers): Promise<void> {
    const db = statsDb();
    const ua = headers.get("user-agent") ?? "";
    if (!db || !ua || BOTS.test(ua)) return;

    const events = cleanEvents(body.events);
    const vitals = cleanVitals(body.vitals);
    if (!events.length && !vitals.length) return;

    const day = statsDay();
    if (salt?.day !== day) {
        const { data, error } = await db.rpc("get_daily_salt", { p_day: day });
        if (error) throw error;
        salt = { day, value: data as string };
    }
    // The address is only used here, to tell today's visitors apart; it is never stored.
    const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const hash = createHash("sha256").update(`${salt.value}|${ip}|${ua}`).digest("hex");

    const { error } = await db.rpc("record_batch", {
        p_day: day,
        p_env: statsEnv(),
        p_hash: hash,
        p_visit: {
            referrer: text(body.referrer),
            utm_source: text(body.utm_source, 60),
            utm_campaign: text(body.utm_campaign, 60),
            country: text(headers.get("x-vercel-ip-country"), 2),
            device: deviceOf(ua),
            os: osOf(ua),
            lite: body.lite === true,
        },
        p_events: events,
        p_vitals: vitals,
    });
    if (error) throw error;
}
