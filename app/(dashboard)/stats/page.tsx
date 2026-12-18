import { isSignedIn } from "@/lib/analytics/auth";
import { ENVS, getReport, parseQuery, type Report } from "@/lib/analytics/report";
import { Bars, Card, DailyChart, percent, Stat } from "@/components/stats/blocks";
import { SITE_URL } from "@/lib/site-config";
import { RELEASE_REPO } from "@/lib/downloads";
import { addNote, deleteNote, signOut } from "./actions";
import LinkBuilder from "./link-builder";
import LoginForm from "./login-form";

const LINKS = [
    ["Vercel project and Analytics", "https://vercel.com/min-s-works/pawse"],
    ["Supabase", "https://supabase.com/dashboard"],
    ["GitHub releases", `https://github.com/${RELEASE_REPO}/releases`],
    ["Website code", "https://github.com/jjobligado/pawse-website"],
    ["Web3Forms", "https://app.web3forms.com"],
    ["Live website", SITE_URL],
];

const OTHER: Record<string, string> = {
    skip_intro: "Pressed Skip Intro (button removed)",
    other_platforms_open: "Opened Other Platforms",
    send_to_desktop: "Shared the link from a phone",
    reduced_animations: "Turned animations down",
};

const ENV_NAMES = { production: "Live site", preview: "Previews", development: "Local testing" };

/** Google's thresholds for "good", in the unit each is recorded in. */
const GOOD: Record<string, number> = { LCP: 2500, INP: 200, CLS: 0.1, FCP: 1800, TTFB: 800 };

const GRID = "grid gap-3 md:grid-cols-2";
const HEADING = "mt-8 mb-3 font-pixel text-2xl font-semibold text-ink";
const FIELD = "rounded-control border border-stroke bg-white px-2 py-1 text-sm";
const chip = (on: boolean) =>
    `rounded-pill border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-white" : "border-stroke bg-white text-ink"}`;

export default async function StatsPage({ searchParams }: PageProps<"/stats">) {
    if (!(await isSignedIn())) return <LoginForm />;

    const query = parseQuery(await searchParams);
    let now: Report;
    let before: Report;
    try {
        [now, before] = await Promise.all([
            getReport(query.env, query.from, query.to),
            getReport(query.env, query.previousFrom, query.previousTo),
        ]);
    } catch (error) {
        return (
            <p role="alert" className="mx-auto max-w-md px-4 py-24 text-center text-sm text-danger">
                Could not load the numbers: {error instanceof Error ? error.message : "unknown error"}. Check that both SQL
                files in supabase/migrations have been run.
            </p>
        );
    }

    const t = now.totals;
    const b = before.totals;
    const traffic = (kind: string) => now.traffic.filter((r) => r.kind === kind);
    const actions = (kind: string) => now.actions.filter((r) => r.kind === kind);
    const downloads = now.assets.reduce((sum, a) => sum + Number(a.value), 0);
    const broken = now.links.filter((l) => l.status !== 200);
    const dates: Record<string, string> =
        query.range === "custom" ? { from: query.from, to: query.to } : { range: query.range };
    const href = (params: Record<string, string>) => `/stats?${new URLSearchParams(params)}`;

    return (
        <div className="mx-auto max-w-5xl px-3 py-6 sm:px-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-pixel text-3xl font-semibold text-ink">PAWSE Stats</h1>
                <form action={signOut}>
                    <button className="cursor-pointer text-sm text-muted underline">Sign Out</button>
                </form>
            </header>

            <nav aria-label="Date range" className="mt-4 flex flex-wrap items-center gap-2">
                {["today", "7", "30", "90"].map((r) => (
                    <a key={r} href={href({ env: query.env, range: r })} className={chip(query.range === r)}>
                        {r === "today" ? "Today" : `${r} days`}
                    </a>
                ))}
                <form className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="env" value={query.env} />
                    <input type="date" name="from" defaultValue={query.from} aria-label="From" className={FIELD} />
                    <input type="date" name="to" defaultValue={query.to} aria-label="To" className={FIELD} />
                    <button className={`cursor-pointer ${chip(query.range === "custom")}`}>Show</button>
                </form>
            </nav>
            <nav aria-label="Which traffic" className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">Traffic from:</span>
                {ENVS.map((env) => (
                    <a key={env} href={href({ env, ...dates })} className={chip(query.env === env)}>
                        {ENV_NAMES[env]}
                    </a>
                ))}
            </nav>

            {broken.length > 0 && (
                <p role="alert" className="mt-4 rounded-card border border-danger-border bg-danger-soft p-3 text-sm text-danger">
                    Download links not working (checked {broken[0].day}):{" "}
                    {broken.map((l) => `${l.asset} (${l.status})`).join(", ")}
                </p>
            )}

            <h2 className={HEADING}>Overview</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <Stat
                    label="Download click rate"
                    value={percent(t.clicking_visits, t.visits)}
                    now={t.visits ? t.clicking_visits / t.visits : 0}
                    before={b.visits ? b.clicking_visits / b.visits : 0}
                />
                <Stat label="Visits" value={String(t.visits)} now={t.visits} before={b.visits} />
                <Stat label="Page views" value={String(t.page_views)} now={t.page_views} before={b.page_views} />
                <Stat label="Download clicks" value={String(t.download_clicks)} now={t.download_clicks} before={b.download_clicks} />
                <Stat label="GitHub downloads (all time)" value={String(downloads)} />
                <Stat label="Contact messages" value={String(t.contact_sent)} now={t.contact_sent} before={b.contact_sent} />
            </div>
            <div className="mt-3">
                <Card title="Visits per day">
                    <DailyChart daily={now.daily} notes={now.notes} />
                </Card>
            </div>

            <h2 className={HEADING}>Traffic</h2>
            <p className="mb-3 text-xs text-muted">Numbers are visits. The percentage is how many of them clicked download.</p>
            <div className={GRID}>
                <Card title="Referring sites"><Bars rows={traffic("referrer")} rate /></Card>
                <Card title="Our tagged links"><Bars rows={traffic("campaign")} rate /></Card>
                <Card title="Countries"><Bars rows={traffic("country")} rate /></Card>
                <Card title="Devices"><Bars rows={traffic("device")} rate /></Card>
                <Card title="Operating systems"><Bars rows={traffic("os")} rate /></Card>
            </div>

            <h2 className={HEADING}>Conversion</h2>
            <div className={GRID}>
                <Card title="From visit to download click" note="The header button can be clicked without scrolling to the download section.">
                    <Bars
                        rows={[
                            { label: "Visits", value: t.visits },
                            { label: "Reached the download section", value: t.reached_download },
                            { label: "Clicked a download button", value: t.clicking_visits },
                        ]}
                    />
                </Card>
                <Card title="Installer chosen" note="Visits that clicked each one."><Bars rows={actions("build")} /></Card>
                <Card title="Button used"><Bars rows={actions("placement")} /></Card>
                <Card title="GitHub downloads by file" note="To date. Includes automatic updates.">
                    <Bars rows={now.assets.map((a) => ({ label: a.asset, value: Number(a.value) }))} />
                </Card>
            </div>

            <h2 className={HEADING}>Behaviour</h2>
            <div className={GRID}>
                <Card title="Sections reached" note="Visits that scrolled to each."><Bars rows={actions("section")} /></Card>
                <Card title="FAQ questions opened"><Bars rows={actions("faq")} /></Card>
                <Card title="Navigation clicks"><Bars rows={actions("nav")} /></Card>
                <Card title="Other actions">
                    <Bars rows={actions("other").map((r) => ({ ...r, label: OTHER[r.label] ?? r.label }))} />
                </Card>
            </div>

            <h2 className={HEADING}>Site Quality</h2>
            <div className={GRID}>
                <Card title="Speed for real visitors" note="3 out of 4 readings are this good or better. Milliseconds, except CLS (layout shift).">
                    {now.vitals.length ? (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted">
                                    <th className="font-medium">Measure</th>
                                    <th className="font-medium">Device</th>
                                    <th className="font-medium">Value</th>
                                    <th className="font-medium">Readings</th>
                                </tr>
                            </thead>
                            <tbody className="tabular-nums">
                                {now.vitals.map((v) => (
                                    <tr key={v.metric + v.device}>
                                        <td>{v.metric}</td>
                                        <td>{v.device}</td>
                                        <td className={v.p75 <= (GOOD[v.metric] ?? Infinity) ? "text-success" : "text-danger"}>
                                            {v.metric === "CLS" ? v.p75.toFixed(3) : Math.round(v.p75)}
                                        </td>
                                        <td>{v.samples}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-sm text-muted">Nothing yet.</p>
                    )}
                </Card>
                <Card title="Animations">
                    <p className="text-sm text-ink">{percent(t.lite_visits, t.visits)} of visits got the lighter version.</p>
                </Card>
                <Card title="Pages not found"><Bars rows={actions("not_found")} /></Card>
                <Card title="Error screens shown"><Bars rows={actions("page_error")} /></Card>
                <Card title="Contact form failures" note={`${t.contact_failed} in this range.`}>
                    <Bars rows={actions("contact_failed")} />
                </Card>
            </div>

            <h2 className={HEADING}>Tools</h2>
            <div className={GRID}>
                <Card title="Notes" note="Mark a release or a post. It shows as a dot on the chart.">
                    <form action={addNote} className="flex flex-wrap gap-2">
                        <input type="date" name="day" defaultValue={query.to} aria-label="Date" className={FIELD} />
                        <input name="text" required maxLength={140} aria-label="Note" placeholder="e.g. Posted on LinkedIn" className={`min-w-0 flex-1 ${FIELD}`} />
                        <button className={`cursor-pointer ${chip(false)}`}>Add</button>
                    </form>
                    <ul className="mt-3 flex flex-col gap-1 text-sm">
                        {now.notes.map((n) => (
                            <li key={n.id} className="flex justify-between gap-2">
                                <span><span className="text-muted">{n.day}</span> {n.text}</span>
                                <form action={deleteNote}>
                                    <input type="hidden" name="id" value={n.id} />
                                    <button className="cursor-pointer text-xs text-muted underline">Remove</button>
                                </form>
                            </li>
                        ))}
                    </ul>
                </Card>
                <Card title="Make a tagged link"><LinkBuilder site={SITE_URL} /></Card>
                <Card title="Export">
                    <a
                        className="text-sm font-medium text-ink underline"
                        href={`/stats/export?${new URLSearchParams({ env: query.env, from: query.from, to: query.to })}`}
                    >
                        Download this range as CSV
                    </a>
                </Card>
                <Card title="Other sites">
                    <ul className="flex flex-col gap-1 text-sm">
                        {LINKS.map(([label, url]) => (
                            <li key={url}>
                                <a className="text-ink underline" href={url} target="_blank" rel="noreferrer">{label}</a>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </div>
    );
}
