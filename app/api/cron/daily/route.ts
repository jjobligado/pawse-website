import { statsDay, statsDb } from "@/lib/analytics/db";
import { DOWNLOAD_BASE, INSTALLER_FILES, RELEASE_REPO } from "@/lib/downloads";

type Release = { tag_name: string; draft: boolean; assets: { name: string; download_count: number }[] };

/** Run once a day by Vercel (vercel.json), which sends CRON_SECRET with the request. */
export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
        return new Response(null, { status: 401 });
    }
    const db = statsDb();
    if (!db) return Response.json({ error: "no database configured" }, { status: 503 });

    const day = statsDay();
    const failed: string[] = [];
    const step = async (name: string, run: () => Promise<void>) => {
        try {
            await run();
        } catch (error) {
            console.error(`stats cron: ${name} failed`, error);
            failed.push(name);
        }
    };

    await step("cleanup", async () => {
        const { error } = await db.rpc("cleanup_stats", { p_today: day });
        if (error) throw error;
    });

    await step("downloads", async () => {
        const response = await fetch(`https://api.github.com/repos/${RELEASE_REPO}/releases?per_page=100`, {
            headers: { Accept: "application/vnd.github+json", "User-Agent": "stats-cron" },
            cache: "no-store",
        });
        if (!response.ok) throw new Error(`GitHub ${response.status}`);
        const rows = ((await response.json()) as Release[])
            .filter((r) => !r.draft)
            .flatMap((r) =>
                r.assets
                    .filter((a) => INSTALLER_FILES.includes(a.name))
                    .map((a) => ({ day, release: r.tag_name, asset: a.name, downloads: a.download_count })),
            );
        if (!rows.length) return; // no release yet
        const { error } = await db.from("download_snapshots").upsert(rows);
        if (error) throw error;
    });

    await step("links", async () => {
        const rows = await Promise.all(
            INSTALLER_FILES.map(async (asset) => {
                // HEAD follows GitHub's redirects without downloading, so it adds nothing to the counts.
                const response = await fetch(`${DOWNLOAD_BASE}/${asset}`, { method: "HEAD", cache: "no-store" });
                return { day, asset, status: response.status };
            }),
        );
        const { error } = await db.from("link_checks").upsert(rows);
        if (error) throw error;
    });

    return Response.json({ day, failed }, { status: failed.length ? 500 : 200 });
}
