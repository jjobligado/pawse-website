import { isSignedIn } from "@/lib/analytics/auth";
import { getReport, parseQuery } from "@/lib/analytics/report";

/** Visitors choose some of these texts (tags, paths), so keep spreadsheets from running them. */
const cell = (value: unknown) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export async function GET(request: Request) {
    if (!(await isSignedIn())) return new Response(null, { status: 401 });
    const query = parseQuery(Object.fromEntries(new URL(request.url).searchParams));
    const report = await getReport(query.env, query.from, query.to);
    const rows = [
        ["section", "label", "value", "clicked_download"],
        ...report.daily.map((d) => ["daily_visits", d.day, d.visits, d.clicks]),
        ...report.traffic.map((r) => [r.kind, r.label, r.value, r.clicked]),
        ...report.actions.map((r) => [r.kind, r.label, r.value, ""]),
        ...report.assets.map((a) => ["github_downloads", a.asset, a.value, ""]),
    ];
    return new Response(rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="pawse-stats-${query.from}-to-${query.to}.csv"`,
            "Cache-Control": "no-store",
        },
    });
}
