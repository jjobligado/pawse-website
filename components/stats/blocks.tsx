/** The dashboard's building blocks: plain HTML, no chart library. */
import type { Report, Row } from "@/lib/analytics/report";

export function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <section className="min-w-0 rounded-card border border-stroke bg-white p-4">
            <h3 className="text-sm font-semibold text-ink">{title}</h3>
            {note && <p className="mt-1 text-xs text-muted">{note}</p>}
            <div className="mt-3">{children}</div>
        </section>
    );
}

export function Stat({ label, value, now, before }: { label: string; value: string; now?: number; before?: number }) {
    const change = before && now !== undefined ? Math.round(((now - before) / before) * 100) : null;
    return (
        <div className="rounded-card border border-stroke bg-white p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</p>
            {change !== null && (
                <p className={`text-xs ${change > 0 ? "text-success" : change < 0 ? "text-danger" : "text-muted"}`}>
                    {change > 0 ? "+" : ""}
                    {change}% vs previous
                </p>
            )}
        </div>
    );
}

export const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%");

/** A ranked list with a bar behind each row. `rate` adds the share of each row's visits that clicked download. */
export function Bars({ rows, rate = false }: { rows: Row[]; rate?: boolean }) {
    if (!rows.length) return <p className="text-sm text-muted">Nothing yet.</p>;
    const max = Math.max(...rows.map((r) => r.value), 1);
    return (
        <ul className="flex flex-col gap-1">
            {rows.slice(0, 10).map((r) => (
                <li key={r.label} className="relative flex justify-between gap-3 px-2 py-1 text-sm">
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded bg-sky-100" style={{ width: `${(r.value / max) * 100}%` }} />
                    <span className="relative min-w-0 break-words text-ink">{r.label}</span>
                    <span className="relative shrink-0 tabular-nums text-ink">
                        {r.value}
                        {rate && <span className="ml-2 text-muted">{percent(r.clicked ?? 0, r.value)}</span>}
                    </span>
                </li>
            ))}
        </ul>
    );
}

export function DailyChart({ daily, notes }: { daily: Report["daily"]; notes: Report["notes"] }) {
    const max = Math.max(...daily.map((d) => d.visits), 1);
    const noted = new Set(notes.map((n) => n.day));
    return (
        <div>
            <p className="text-xs text-muted">Light: visits. Dark: visits that clicked download. Dot: a note. Tallest day: {max}.</p>
            <div className="mt-2 flex h-40 items-end gap-px">
                {daily.map((d) => (
                    <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col" title={`${d.day}: ${d.visits} visits, ${d.clicks} clicked`}>
                        <div className="flex min-h-0 flex-1 flex-col justify-end">
                            <div className="flex flex-col justify-end rounded-t bg-sky-fill" style={{ height: `${(d.visits / max) * 100}%` }}>
                                <div className="bg-accent-strong" style={{ height: d.visits ? `${(d.clicks / d.visits) * 100}%` : 0 }} />
                            </div>
                        </div>
                        <div className={`mx-auto mt-1 size-1.5 shrink-0 rounded-full ${noted.has(d.day) ? "bg-ink" : ""}`} />
                    </div>
                ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted">
                <span>{daily[0]?.day}</span>
                <span>{daily.at(-1)?.day}</span>
            </div>
        </div>
    );
}
