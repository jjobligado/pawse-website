import { recordBatch } from "@/lib/analytics/record";

const MAX_BYTES = 8192;

/** Receives the site's own events (lib/analytics/track). Visitors never see a result. */
export async function POST(request: Request) {
    // Only our own pages may write: browsers always send Origin with a POST.
    const origin = request.headers.get("origin");
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) {
        return new Response(null, { status: 403 });
    }
    const raw = await request.text();
    if (raw.length > MAX_BYTES) return new Response(null, { status: 413 });

    let body: unknown;
    try {
        body = JSON.parse(raw);
    } catch {
        return new Response(null, { status: 400 });
    }
    if (!body || typeof body !== "object") return new Response(null, { status: 400 });

    // The team's own devices (marked at dashboard login) are not counted.
    if (!/(?:^|;\s*)pawse_owner=1/.test(request.headers.get("cookie") ?? "")) {
        try {
            await recordBatch(body as Record<string, unknown>, request.headers);
        } catch (error) {
            console.error("stats: could not record", error);
        }
    }
    return new Response(null, { status: 204 });
}
