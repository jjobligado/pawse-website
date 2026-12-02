import type { CSSProperties } from "react";

/**
 * The PAWSE Dashboard's Weekly Flow chart (the app's .graph in settings.html,
 * bars drawn by settings.js): one bar per day, today's bar in the top
 * companion's light theme colour, a dashed line at the week's average.
 * The app's hover states remain (CSS only): the bar darkens and lifts with a
 * time tooltip, the day label goes bold.
 */

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function formatHm(seconds: number) {
    return { h: Math.floor(seconds / 3600), m: Math.floor((seconds % 3600) / 60) };
}

/** The app's average format: "1h 46m", "2h" or "45m" (minutes rounded) */
export function formatAvg(seconds: number) {
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

type WeeklyFlowProps = {
    /** Focus seconds per day, Sunday first */
    week: number[];
    /** 0-6, or -1 before the visitor's date is known (server render) */
    todayIndex: number;
    /** e.g. "Nov 29 - Dec 5" */
    range: string;
};

export default function WeeklyFlow({ week, todayIndex, range }: WeeklyFlowProps) {
    // As settings.js: the average counts days with focus; the scale fits both the tallest bar and the average
    const active = week.filter((s) => s > 0);
    const avg = active.length ? Math.round(active.reduce((a, b) => a + b, 0) / active.length) : 0;
    const ceiling = Math.max(...week, avg, 1);

    return (
        <div className="dc-graph" aria-hidden="true">
            <div className="dc-graph-head">
                <p className="dc-h2">Weekly Flow</p>
                <div className="dc-picker">
                    <span className="dc-arrow">&#8249;</span>
                    <span className="dc-range">{range}</span>
                    <span className="dc-arrow dc-arrow-off">&#8250;</span>
                </div>
            </div>
            <div className="dc-legend">
                <span><i className="dc-sw" />Completed</span>
                <span><i className="dc-sw dc-sw-today" />Today</span>
            </div>
            <div className="dc-bars">
                {week.map((s, i) => {
                    const t = formatHm(s);
                    return (
                        <div key={DAYS[i]} className={`dc-col ${i === todayIndex ? "dc-today" : ""}`}>
                            <div className="dc-bar" style={{ height: `${(s / ceiling) * 100}%` }}>
                                {s > 0 && (
                                    <span className="dc-tip">
                                        {t.h === 0 && t.m === 0 ? "A few seconds" : `${t.h}h ${t.m}m`}
                                    </span>
                                )}
                            </div>
                            <span className="dc-day">{DAYS[i]}</span>
                        </div>
                    );
                })}
                {avg > 0 && (
                    <div className="dc-avg" style={{ "--avg": (avg / ceiling).toFixed(4) } as CSSProperties}>
                        <span className="dc-avg-label"><strong>{formatAvg(avg)}</strong> avg</span>
                    </div>
                )}
            </div>
        </div>
    );
}
