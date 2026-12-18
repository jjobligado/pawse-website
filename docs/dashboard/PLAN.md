# PAWSE website stats dashboard: plan and tracker

After approval, this whole document is saved as `docs/dashboard/PLAN.md`. It is the single source of truth: update it whenever a task finishes or the plan changes.

## How to resume (read this first)
1. Read this file, then `AGENTS.md`: this Next.js (16.5.1) differs from what you know, so read the guides under `node_modules/next/dist/docs/` before writing code.
2. Find the first unticked task in the Tracker. Check `git log` and `git status` against it.
3. Work on the branch named for the phase. One commit per task, a short update after each. Never push or merge without the owner's (Jasmin's) approval.
4. Tick the task, add a line to the Change log.

Suggested split if done in two sessions: **A** = phases 0 to 3 (collect data), **B** = phases 4 to 7 (show it, document it, launch).

## Context
The site goes public soon. Vercel Analytics on the free plan has no custom events, a 1-month window, and cannot show what visitors do. The goal is one private page that stores the website's statistics, helps improve the site, shows how our work performs, and opens on a phone. Website only; the desktop app is out of scope.

**Main number:** download click rate = visits with a download click / all visits.

## Where it lives
Same repository and same Vercel project as the website: one deploy, free, and it can record the site's events directly.

```
app/
  (site)/            public pages moved here: page.tsx, about/, privacy/, terms/, layout.tsx (header, footer)
  (dashboard)/stats/ dashboard pages and login, own plain layout
  api/track/         receives events
  api/cron/daily/    daily job
  layout.tsx         <html>, fonts, scripts only
components/stats/    cards, charts, tables
lib/analytics/       track.ts (browser), events.ts (allowed names), record.ts and queries.ts (server), auth.ts
supabase/migrations/ database tables as SQL
docs/
  README.md          index
  dashboard/PLAN.md  this file
  launch/CHECKLIST.md
  performance/       OPTIMIZATION.md, PERFORMANCE_BASELINE.md, RESPONSIVE_AUDIT.md
  design/            DOWNLOAD_SPEC.md, HERO_ROOM_IDEAS.md, SPRITES.md
```
`(site)` and `(dashboard)` are Next.js route groups: web addresses do not change. The 404 and error pages must be checked after the move. Existing code is not otherwise reorganised.

## Tools and setup

| Tool | Used for | Cost | Who sets it up |
| --- | --- | --- | --- |
| Supabase (Postgres) | Stores statistics | Free: 500 MB, 2 active projects, pauses after 1 week idle | Jasmin creates the project (Singapore region) |
| Vercel | Hosting, daily job, preview links, existing Web Analytics | Free (cron runs once a day) | Already set up; Jasmin adds the variables |
| GitHub | Code, release download counts | Free | Already set up; backend dev publishes the release |
| `@supabase/supabase-js` | Server-side database access | Free | Code |
| Charts | Small hand-written SVG, no chart library | Free | Code |

Variables (Vercel and `.env.local`; names only go in `.env.example`; none are `NEXT_PUBLIC_`):
`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `STATS_PASSWORD`, `STATS_SESSION_SECRET`, `CRON_SECRET`.
Jasmin enters all secrets themselves; they are never pasted into chat or committed.

## How data flows
Browser event -> `/api/track` -> Supabase -> `/stats` reads it on the server.

- **A visit** = one visitor per day (Philippine time). The server hashes IP + browser string with a random salt that changes daily and is deleted afterwards. The IP is never stored.
- **No cookies or browser storage** for visitor tracking.
- **Tables:** `visits` (day, temporary hash, referrer site, `utm_source`/`utm_campaign`, country, device, OS), `events` (visit, name, value, time), `vitals`, `download_snapshots`, `notes`, `daily_salt`.
- The daily job deletes old salts and hashes, so older records cannot be linked to a person.
- **Retention:** 13 months, then delete (allows year-on-year comparison).
- **Security:** row level security on every table with no public policies; only the server holds the secret key.
- **Abuse and noise:** fixed list of event names, size limit, same-origin check, bot filter, per-visit cap.
- **Clean data:** every row records production, preview or development; the dashboard shows production only. A device that has logged in to `/stats` is not counted.

## What the dashboard shows
Date range (today, 7, 30, 90 days, custom) with change against the previous period.

| Section | Metrics |
| --- | --- |
| **Overview** | Visits, page views, download clicks, download click rate, GitHub downloads, contact messages |
| **Traffic** | Visits per day, referrer, our tagged links, country, device, OS |
| **Behaviour** | Sections reached (How It Works to Contact), nav clicks, FAQ questions opened, Reduce Animations (the Skip Intro button was removed later) |
| **Conversion** | Funnel: visit, reached download, clicked, plus downloads; clicks by OS and button; "Other platforms"; send-to-desktop on phones; contact sent/failed; rate by traffic source |
| **Downloads** | GitHub count per installer over time, per release; link health |
| **Site quality** | LCP, INP, CLS from real visitors by device, share of lite mode, errors, 404s |
| **Notes** | Release and post markers drawn on the charts |
| **Links** | Vercel Analytics, Vercel deployments, Supabase, GitHub repo and releases, Web3Forms, live site |

Events: `page_view`, `section_view`, `nav_click`, `faq_open`, `skip_intro`, `motion_toggle`, `download_click {os, build, placement}`, `other_platforms_open`, `send_to_desktop`, `contact_sent`, `contact_failed`, `not_found`, `page_error`. No typed text, names or emails are ever recorded.

## Access
- Open `https://trypawse.vercel.app/stats` in any browser, phone included. No terminal and no laptop needed. It can be added to the phone's home screen.
- One password for the team, then a signed login cookie (30 days). Failed attempts are limited.
- Not linked from the site, `noindex`, not in the sitemap.
- The terminal (`npm run dev`) is only for developing it.
- It works on the live address only after the code is merged into `main`; test on preview links first.

## Recommended extras
In this plan:
1. **Download link health:** the daily job checks all four installer links and the dashboard shows a red warning on a 404.
2. **Release and post notes** on the charts, to see whether a change or a post helped.
3. **Tagged-link builder:** makes `?utm_source=...` links to share.
4. **CSV export.**

Later, not in this plan: weekly email summary, public visit counter on the site, a one-question "How did you hear about us?", uptime alerts.

## Cookie banner: not recommended
- Visitor tracking adds no cookies, no saved identifier, no advertising and no third-party trackers.
- The browser storage the site already uses only remembers the animation setting and a slow-device flag, to make the page work well.
- The login cookie is for our team only and is necessary for signing in.
- Still required: say all this in the Privacy Policy.
- **Add a banner if** we later add advertising, social pixels, session recording or an ID that follows visitors across days.

This is not legal advice. EU rules on device access are interpreted strictly; if EU visitors become a focus, have someone qualified check.

## Privacy Policy changes (`app/privacy/page.tsx`)
| Section | Change |
| --- | --- |
| Top | New "Last updated" date |
| 6, analytics | Add "Website usage statistics": pages and sections viewed, buttons clicked (download, navigation, FAQ), referrer and campaign tags, country, device, OS, loading speed and errors; daily scrambled identifier from IP and browser details; IP not stored; no cookies; never the contents of the contact form |
| 6, Speed Insights | Remove the paragraph (it was removed from the code; we measure speed ourselves) |
| 6, browser storage | Replace "without saving ... persistent browser storage": the site saves the animation preference and a slow-device flag in the browser, never sent to us as an identifier |
| 7 | Include usage statistics under the purpose and legitimate interests |
| 8 | Add Supabase (stores website statistics); change the Vercel line to drop "performance monitoring" if nothing of Vercel's measures it |
| 9 | Mention statistics are stored in Singapore |
| 11 | Statistics kept 13 months; daily identifiers removed within 2 days |
| 12 | Statistics cannot be traced to a person after that, so we cannot look up one visitor's records |

## Terms of Service changes (`app/terms/page.tsx`)
- Section 8 (third-party services): add Vercel (hosting and analytics) and Supabase (website statistics).
- New "Last updated" date. No other change is needed for this dashboard.
- Separately: if the desktop app's data will ever go to Supabase, sections 3 and 4 ("no cloud synchronization", "stored locally") and the Privacy Policy must change first.

A teammate owns these pages: share the two tables above and agree who edits, to avoid conflicting changes.

## Setup steps for Jasmin (tasks 1.1 and 1.3)
1. Supabase: create a project in the Singapore region (check a free slot is available).
2. SQL Editor: paste all of `supabase/migrations/0001_stats.sql` and run it once.
3. Project Settings, API Keys: copy the Project URL and a **secret** key (`sb_secret_...`).
4. In `.env.local` add `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, plus `CRON_SECRET` (any long random text).
5. In Vercel add the same three for **Preview** only. Add them to **Production** only once the updated Privacy Policy is going live (phase 5): without them nothing is recorded.

## Dashboard setup (before `/stats` works)
1. Supabase SQL Editor: run all of `supabase/migrations/0002_dashboard.sql` once.
2. In `.env.local` and in Vercel (Production and Preview) add `STATS_PASSWORD` (long, shared with the team) and `STATS_SESSION_SECRET` (random, 16+ characters).

## Tracker
Status: `[ ]` to do, `[x]` done, `[~]` in progress, `[!]` blocked.

### Phase 0: tidy up (`chore/docs-reorg`)
- [x] 0.1 Merge `docs/launch-checklist` into `develop/landing-page`; delete it and the merged `chore/upgrade-next`
- [x] 0.2 Reorganise `docs/` as above with `git mv`, fix references, add the index
- [x] 0.3 Save this plan as `docs/dashboard/PLAN.md`, replacing `DASHBOARD_PLAN.md`

### Phase 1: foundations (`feat/stats-foundation`)
- [x] 1.1 Jasmin: check for a free Supabase project slot, create the project
- [x] 1.2 Tables and row level security in `supabase/migrations/`
- [x] 1.3 Jasmin: run the SQL, add variables to `.env.local` and Vercel
- [x] 1.4 Server-only Supabase client; `.env.example`

### Phase 2: collection (`feat/stats-collection`)
- [x] 2.1 `lib/analytics/` and `/api/track` (validation, daily hash, bot filter)
- [x] 2.2 Page views, traffic source, section views, nav clicks
- [x] 2.3 Download, platform and send-to-desktop events (`hooks/use-platform.ts` users: hero, header, banner, error screen)
- [x] 2.4 FAQ, Skip Intro, motion toggle, contact result (`lib/contact.ts` caller)
- [x] 2.5 Web vitals (`useReportWebVitals`), errors, 404s
- [x] 2.6 Verify events land in the database; no cookies; re-measure scroll (contact and send-to-desktop events still to be seen on a preview)

### Phase 3: daily job (`feat/stats-collection`)
- [x] 3.1 `/api/cron/daily` protected by `CRON_SECRET`, scheduled in `vercel.json`
- [x] 3.2 Cleanup of salts, hashes and old records
- [x] 3.3 GitHub download snapshot (handles "no release yet") and link health check

### Phase 4: dashboard (`feat/stats-dashboard`)
- [x] 4.1 Split routes into `(site)` and `(dashboard)`; check URLs, 404, error page
- [x] 4.2 Login, signed cookie, attempt limit, owner-device exclusion
- [x] 4.3 Overview and Traffic, phone layout first
- [x] 4.4 Behaviour, Conversion, Downloads, Site quality
- [x] 4.5 Notes, tagged-link builder, CSV export, links

### Phase 5: policy (`docs/privacy-stats`)
- [ ] 5.1 Agree wording with the teammate
- [ ] 5.2 Update Privacy Policy and Terms. **Must be live no later than the tracking**

### Phase 6: test
- [ ] 6.1 Preview or live: events, login, phone, Safari, adding and removing a note, the sign-in attempt limit
- [x] 6.2 Lint, types, build, `npm audit`, scroll timing (merged build: median 17 ms, p95 50 ms)

### Phase 7: launch
- [x] 7.1 Jasmin approves the merge to `main` (PR #26)
- [ ] 7.2 Confirm the cron ran on production (first run due 1 AM Philippine time, 2026-12-13)
- [ ] 7.3 Clear test data before the public launch
- [ ] 7.4 After the installers are published: confirm download counts appear

## Verification
- `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm audit` after each phase.
- Trigger each event in a local production build and query the table for it.
- `/api/track` rejects unknown names, oversized bodies and other origins; `/stats` and the cron refuse requests without credentials.
- Supabase's public key cannot read any table.
- DevTools shows no cookies or new storage for an ordinary visitor.
- The site still works if Supabase is unreachable (tracking fails silently).

## Decisions
| Decision | Choice |
| --- | --- |
| Database | Supabase (already known to the team; SQL suits reporting) |
| Cookies | None for visitors, so no banner |
| Vercel Web Analytics | Keep, as a cross-check |
| Speed Insights | Not restored; we collect web vitals ourselves |
| Public visitor counter | Later; the data is collected from the start |

Open (defaults apply if unchanged): retention 13 months; one shared password; separate Supabase project from desktop app data.

## Change log
| Date | Change |
| --- | --- |
| 2026-12-12 | Plan written. Next.js already upgraded to 16.5.1 and merged into `develop/landing-page` (not pushed). Check for a newer patch after the 2026-12-15 security release. |
| 2026-12-12 | Phases 0, 2 and 3 coded on `chore/docs-reorg` < `feat/stats-foundation` < `feat/stats-collection` (each branch contains the one before; none merged or pushed). `demo_use` dropped: the demos are not interactive. Installer names moved to `lib/downloads.ts`. |
| 2026-12-12 | Tested with a stand-in database. Not yet tested: the SQL itself, the real database, contact events, send-to-desktop, the error screen, INP. Scroll timing unchanged (median 17 ms with and without the tracker). |
| 2026-12-12 | SQL run on the real database. Verified locally: visits, events, vitals (including INP), the daily job and link checks. |
| 2026-12-12 | `feat/stats-collection` pushed; Vercel preview deployed. Phase 4 coded on `feat/stats-dashboard` and tested with sample data; 4.2 waits for `0002_dashboard.sql` on the real database. Added a Live/Previews/Local switch. Daily GitHub history is stored and returned but not yet charted. Share image moved into `app/(site)/`. |
| 2026-12-12 | `0002_dashboard.sql` run. Sign-in and dashboard verified against the real database. `feat/stats-dashboard` pushed for preview testing (6.1 next). |
| 2026-12-12 | Merged to `main` (PR #26) and live at `/stats`. **Still open:** Privacy Policy and Terms (phase 5) while tracking is live, preview/phone/Safari test (6.1), first cron run (7.2), clearing any test data (7.3). |
| 2026-12-12 | Checked after the merge: no live visits recorded yet, installers still 404. |

## Next actions
1. Teammate: update the Privacy Policy and Terms (urgent, tracking is live).
2. Jasmin: visit the live site before signing in, then check `/stats` under Live site (6.1).
3. 2026-12-13: confirm the daily job ran (Vercel, Settings, Cron Jobs; or a `link_checks` row in Supabase).
4. Later ideas: chart the daily GitHub download history, public visitor counter.
