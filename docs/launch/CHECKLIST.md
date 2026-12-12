# PAWSE Website: Launch Checklist

Everything besides visuals that has to be done before the public release.
Last updated **2026-12-12**, after the stats dashboard went live (PR #26).

**Launch rule:** we go public only when the Windows, macOS and Linux installers all download. No dead links.

---

## 1. Blockers (cannot launch without these)

- [ ] **Publish the installers.** On 2026-12-12 all four links returned 404 and `educ-jkescritor/Pawse-Releases` had no release at all: `PawseSetup.exe`, `Pawse.dmg`, `Pawse.AppImage`, `Pawse.deb`. File names must match exactly. *Owner: backend dev*
- [ ] After the 2026-12-15 Next.js security release, check for a newer patch (16.5.1 is live).
- [ ] **URGENT: update the Privacy Policy and Terms.** Statistics tracking went live on 2026-12-12 and the policy does not mention it (tables in [the dashboard plan](../dashboard/PLAN.md)). *Owner: teammate*
  - [ ] It says the site uses **Vercel Speed Insights** (`app/privacy/page.tsx`, sections 6 and 8), but that was removed from the code in `4416b1f` (2026-12-05). Decide: add it back, or delete the claim.
  - [ ] It says nothing is saved in persistent browser storage (section 6), but the site saves the **Reduce Animations** choice and a "slow device" flag in `localStorage` (`lib/motion.ts`).
  - [ ] Confirm the Web3Forms retention figure ("up to 30 days") against our plan.
- [x] **Put the final work on `main`** (PR #26, 2026-12-12).

## 2. Verify it works (needs a person or a real device)

- [x] **Contact form:** the team confirmed messages from the website arrive properly.
- [ ] **Downloads, after the release exists:** each of the four links on a real machine, OS detection, "Other platforms", and "send to desktop" on a phone.
- [ ] **First install** on Windows, macOS and Linux, once the release is ready. Check the FAQ's SmartScreen, Gatekeeper and `chmod +x` steps against what really appears.
- [ ] **Confirm the Mac build is universal** (the site says "Apple Silicon & Intel").
- [ ] **Terms and Privacy claims about the app** (offline, local SQLite storage, auto-update behaviour, uninstall steps, the release repo's LICENSE and notices) checked against the shipped build. *Owner: backend dev*
- [ ] **Real phones and a tablet:** iOS Safari and Android Chrome, touch scrolling, landscape, and `/stats`. The merge to `main` is done, so this can start. *Owner: Jasmin*
- [ ] **Browsers:** Edge, Safari, Firefox (only Chrome has been tested).
- [ ] **Error screen** (`app/error.tsx`) seen in a real failure.

## 3. QA still open (we can do these here)

- [ ] Lighthouse against `docs/performance/PERFORMANCE_BASELINE.md`. The baseline predates the sky, desk and scroll work.
- [ ] Scroll smoothness: **re-measure after every major visual change that could affect scrolling** (`scripts/scroll-timing.mjs`). Last reading on the merged build: median 17 ms, p95 50 ms, against a 33 ms target (`docs/performance/OPTIMIZATION.md`); readings on the test machine vary a lot.
- [ ] Accessibility: axe, keyboard-only pass, reduced motion.
- [ ] `docs/performance/RESPONSIVE_AUDIT.md` leftovers: headline near 640px, to-do note near 740px, widths 360 to 568px, footer wordmark and header menu on small screens.
- [ ] `scripts/check-downloads.mjs`: fail if any installer link is a 404. Run before launch and after each release.

## 4. Should do before launch

- [ ] **Security headers** in `next.config.ts`. Live only sends HSTS. Add a CSP (allow `api.web3forms.com` and Vercel Analytics), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] **Domain (optional):** `trypawse.vercel.app` works and `NEXT_PUBLIC_SITE_URL` is unset by choice. If a domain is bought, set it, redeploy, and update links already shared.
- [ ] **Stats dashboard, follow-ups** (live at `/stats`; [plan and tracker](../dashboard/PLAN.md)): test on phones and Safari, confirm the first daily run, clear test numbers before the public launch.
- [ ] **Sitemap dates:** `app/sitemap.ts` stamps every page with the build date.
- [ ] **README:** `public/figma-mockup.png` is missing (broken image), the "Work in Progress" badge is still there, and the repo is public.

## 5. Decisions

- [x] **Testimonials:** backlogged until there is real feedback after launch. `feat/testimonials` stays unmerged.
- [x] **About page:** everyone is fine with their profile links being public.
- [ ] **Share image:** the current one is a capture of the hero. Replace with designed art if wanted, after the visual changes.
- [ ] **Contact emails look plain and unorganised** (team feedback): redesign the received email, and optionally auto-reply to the visitor. A custom layout likely means Resend, which needs a domain.

## 6. After launch

- [ ] Submit the sitemap in Google Search Console.
- [ ] Check the JSON-LD with Google's Rich Results Test.
- [ ] Watch Vercel Analytics, the team inbox and GitHub download counts.

---

## Done

- [x] Contact form key set in Vercel (seen in the live bundle, 2026-12-12).
- [x] Contact form: 15 s timeout, offline check, keeps the typed message, honeypot.
- [x] Terms no longer claim the app is open source; Supabase and signup mentions removed; Web3Forms listed (PR #23).
- [x] Share image and `summary_large_image` card.
- [x] Error screens (`app/error.tsx`, `app/global-error.tsx`) and 404 page.
- [x] Analytics: Vercel Web Analytics plus our own stats dashboard (Supabase), no visitor cookies, so no consent banner.
- [x] Stats collection and password-protected dashboard live at `/stats` (PR #26).
- [x] Next.js 16.5.1, `npm audit` clean.
- [x] On the merged build, 2026-12-12: lint, types, build and audit pass.
- [x] Performance fixes, lite mode, skip button, mobile menu, back to top (`website-optimization`).
- [x] Canonical URLs, sitemap, robots.txt, JSON-LD.
- [x] On `develop/landing-page`, 2026-12-12: `npm run lint`, `tsc --noEmit` and `next build` pass.
- [x] On the live site, 2026-12-12: `/`, `/about`, `/privacy`, `/terms`, robots, sitemap and share image return 200; unknown pages and `/dev/testimonials` return 404; `/#faq` lands correctly; no console errors, broken images or dead anchors on the home page (Chrome, narrow window).

## Status log

| Date | Note |
| --- | --- |
| 2026-11-28 | Checklist created. |
| 2026-12-12 | Full re-audit. New: Next.js security advisories, two Privacy Policy mismatches. |
| 2026-12-12 | Team confirmed contact form delivery. Testimonials backlogged; About links approved. |
| 2026-12-12 | Next.js upgraded and the stats dashboard merged to `main`. Privacy Policy and Terms now urgent. |
