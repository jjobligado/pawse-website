/** Browser side: queues events and sends them in small batches. No cookies, nothing stored. */
import type { EventName } from "./events";

type Event = { name: EventName; props?: Record<string, string> };
type Vital = { metric: string; value: number; path: string };

let events: Event[] = [];
let vitals: Vital[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let source: { referrer?: string; utm_source?: string; utm_campaign?: string } | undefined;

/** Where the visit came from, read once, before navigation changes the address. */
export function visitSource() {
    if (source) return source;
    const query = new URLSearchParams(window.location.search);
    let referrer: string | undefined;
    try {
        const from = new URL(document.referrer);
        if (from.host !== window.location.host) referrer = from.host;
    } catch {}
    source = {
        referrer,
        utm_source: query.get("utm_source") ?? undefined,
        utm_campaign: query.get("utm_campaign") ?? undefined,
    };
    return source;
}

export function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!events.length && !vitals.length) return;
    const body = JSON.stringify({
        ...visitSource(),
        lite: document.documentElement.hasAttribute("data-lite"),
        events,
        vitals,
    });
    events = [];
    vitals = [];
    try {
        // A beacon still arrives when the visitor is leaving or the page reloads.
        navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } catch {}
}

function schedule() {
    timer ??= setTimeout(flush, 1500);
    if (events.length + vitals.length >= 20) flush();
}

export function track(name: EventName, props?: Record<string, string>) {
    events.push({ name, props });
    schedule();
}

export function trackVital(metric: string, value: number) {
    vitals.push({ metric, value, path: window.location.pathname });
    schedule();
}
