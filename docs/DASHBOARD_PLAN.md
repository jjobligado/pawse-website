# Website stats dashboard: plan

Drafted 2026-12-12. Status: awaiting approval, nothing built.

## Goal
One private page that stores the website's statistics, helps improve the site, and tracks how our work on it performs. Website only; the desktop app is out of scope.

**Main number:** download click rate (visits with a download click / visits).

## What to track

| Group | Question | Metrics |
| --- | --- | --- |
| Traffic | Who comes, from where? | Daily visits, page views, referrer, `utm_source` of our own links, country, device, OS |
| Behaviour | What do they do? | Sections reached, nav clicks, FAQ questions opened, Skip Intro, demo interactions, Reduce Animations |
| Conversion | Do they get the app? | Download clicks by OS and button, "Other platforms", send-to-desktop on phones, contact sent/failed |
| Downloads | Did files transfer? | GitHub `download_count` per file, saved daily |
| Site quality (our work) | Is it fast and unbroken? | LCP, INP, CLS from real visitors, share of lite mode, errors, 404s, contact failures |

Release markers on the charts show whether a change helped.

## How
- `/api/track` adds to daily totals in Upstash Redis (free tier, added through Vercel).
- No cookies, nothing stored in the browser, no IP addresses kept. A hash that changes daily prevents double counting.
- A daily Vercel cron saves the GitHub download counts.
- `/stats`: password-protected page with date range, totals, trends, funnel (visit, reached download, clicked, downloaded) and links to Vercel Analytics and the GitHub releases.
- Skip bots and localhost; reset test data before launch.

## Limits
- Totals only: no individual journeys and no unique people across days.
- GitHub counts include auto-updates, and a download is not an install.
- Bot filtering is basic.

## Order
1. Collection (before launch, so no data is lost).
2. Dashboard page.
3. GitHub snapshots (once a release exists).
4. Privacy Policy text (teammate or dev): events collected, daily hash, error and speed data.
5. Later: public visit counter on the site.

## Alternative considered
Umami Cloud: ready-made, cookieless, has custom events, but the data and dashboard live on their site.
