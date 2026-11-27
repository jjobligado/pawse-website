# PAWSE Website: Launch Checklist

Everything besides visuals that has to be done before the public release.
Audited 2026-11-28. Tick items off as they land, and add the date and branch or PR.

**Launch rule:** we go public only when the Windows, macOS and Linux installers all download. No dead links.

---

## 1. Hard blockers

- [ ] **Publish the installers.** On 2026-11-28, all four links on `educ-jkescritor/Pawse-Releases/releases/latest/download/` returned 404: `PawseSetup.exe`, `Pawse.dmg`, `Pawse.AppImage`, `Pawse.deb`. *Owner: backend dev*
- [ ] **Fix the Terms page's open-source claim.** `app/terms/page.tsx:75` says the source is public on GitHub under MIT. PAWSE is **not** open source. *Owner: teammate (footer pages)*
- [ ] **Make the Privacy Policy match the real site.** *Owner: teammate (footer pages)*
  - [ ] Remove the beta/launch email signup and the **Supabase** mentions (lines 16, 41, 79, 85, 96, 123, 137). The site has no signup form.
  - [ ] Remove or correct "uses cookies to understand how visitors use the website" (line 65). Right now the site has no analytics and sets no cookies. See item 13.
  - [ ] Add **Web3Forms**, the service the contact form sends through to `pawseapp.team@gmail.com`.
  - [ ] Stop calling it "our GitHub repository" as if the repo were public (lines 16, 192).
  - [ ] Make the same Supabase and GitHub fixes in `app/terms/page.tsx:101`.
- [ ] **Confirm the Mac build.** The site says "Apple Silicon & Intel" for one `Pawse.dmg`. Confirm it's a universal build, or change the copy in `hooks/use-platform.ts`. *Owner: backend dev*

## 2. Deployment and config

- [ ] **Domain:** choose and connect the production domain, then set `NEXT_PUBLIC_SITE_URL` in Vercel. Until then, canonical URLs, the sitemap, robots.txt and JSON-LD use the `*.vercel.app` address.
- [ ] **Contact form key:** set `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` in Vercel and redeploy.
  - [ ] Send a real test message, then check that it arrives, isn't marked as spam, and that "Reply" goes to the visitor.
- [ ] **Merge the work into `main`.** `develop/landing-page` was 153 commits ahead of `main` on 2026-11-28.
  - [ ] Finish and merge `feat/hero-refinements`.
  - [ ] Merge `feat/testimonials`. It stays hidden while `SAMPLE = true`.
  - [ ] Open the final PR from `develop/landing-page` into `main`.
- [ ] **Security headers** in `next.config.ts`: a CSP that allows `api.web3forms.com`, plus `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`.

## 3. Sharing and SEO

- [ ] **Share image:** add `app/opengraph-image.png` (1200×630) and set `twitter.card` to `summary_large_image` in `app/layout.tsx`.
- [ ] **Sitemap dates:** `app/sitemap.ts` stamps every page with the build date. Use fixed dates per page instead.
- [ ] **After launch:** submit the sitemap in Google Search Console.
- [ ] **After launch:** check the JSON-LD (SoftwareApplication + FAQPage) with Google's Rich Results Test.

## 4. Content decisions

- [ ] **Testimonials:** collect real beta quotes with consent records, then set `SAMPLE = false`, delete the unused variants and remove `/dev/testimonials`. If no quotes arrive in time, launch without the section.
- [ ] **Analytics:** decided 2026-11-28. Use Umami Cloud + Vercel Speed Insights + GitHub download counts, all cookieless. See section 6.
- [ ] **Unsigned-installer help:** do a real first install on Windows, macOS and Linux. Make sure the FAQ's SmartScreen and Gatekeeper steps match what people actually see.
- [ ] **About page:** each team member confirms they're fine with their LinkedIn and GitHub profiles being public.
- [ ] **README (optional):** remove the "Work in Progress" badge and decide whether the Figma prototype link stays.

## 5. Final QA (`chore/launch-qa`)

- [ ] Run Lighthouse against `docs/PERFORMANCE_BASELINE.md`. Re-check LCP and JS size, because the sky, desk and scroll-linked work came after that baseline.
- [ ] Accessibility: run axe, do a keyboard-only pass, and check with `prefers-reduced-motion` on.
- [ ] Browsers: Chrome, Edge, Safari and Firefox.
- [ ] Phones: a real iPhone and a real Android phone, including the "send to desktop" flow.
- [ ] Downloads: check OS detection, the `?os=` override and the "Other platforms" list, and confirm every link resolves once the release is live.
- [ ] 404 page, every header and footer link, and the contact form in production.
- [ ] `npm run lint`, `npx tsc --noEmit` and `next build` all pass on `main`.

## 6. Cookies, error states, contact emails and analytics

Planned 2026-11-28; nothing is built yet. Each branch comes off `develop/landing-page`.

### 6a. Analytics decision

| Need | Tool (all free tier) | Why |
| --- | --- | --- |
| Visitors, pages, referrers, countries, devices | **Umami Cloud Hobby** (about 100K events/month, 6-month history) | No cookies, so **no consent banner**. It has custom events, which Vercel Hobby doesn't. |
| Visit → download ratio, visitor behaviour | Umami custom events + funnel/goal report | Shows download clicks by OS, which FAQ questions get opened, how far people scroll, and more. |
| Page speed (Core Web Vitals from real visitors) | **Vercel Speed Insights** | One component, shows in the Vercel dashboard we already use. |
| Real downloads per platform | **GitHub release `download_count`** | The ground truth. GitHub has no screen for it, so a script prints it. |

- **Not building our own:** we'd need bot filtering, a database and stored visitor IPs (more privacy work), a dashboard, and to fit within Vercel Hobby's function limits. That's weeks of work for a worse copy of Umami.
- **Not using Google Analytics or Microsoft Clarity:** both set cookies, so we'd need a consent banner. Clarity's heatmaps and session recordings are worth adding later, but only if Umami's data stops being enough, and that would mean adding a consent banner.
- [ ] During setup, check whether Umami Hobby includes the Funnel and Goals reports. If not, compare visitor count with `download_click` count side by side.
- [ ] Check the current limits on the live pricing pages: Umami, Vercel Speed Insights, Web3Forms and Resend.

### 6b. Cookies

- [x] Decision: the site keeps setting **no cookies**, so it needs no consent banner. Umami and Speed Insights are both cookieless.
- [ ] Privacy Policy handoff to the teammate, on top of section 1:
  - "We set no cookies."
  - Umami collects anonymous visit stats.
  - Vercel Speed Insights collects page performance.
  - The contact form goes through Web3Forms now, and Resend later.

### 6c. `feat/error-states`

- [ ] `app/error.tsx`. In Next 16 the props are `{ error, retry }`; see `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`.
  - Reuses the layout of `app/not-found.tsx`.
  - Says "Something Went Wrong", with **Try again**, **Back to Home**, and a link to email us.
  - Logs the error, sends a `page_error` event, and is set to `noindex`.
- [ ] `app/global-error.tsx`: the fallback when the root layout itself crashes. It renders its own `<html>`/`<body>`, with a short message, a reload button and a home link.
- [ ] Contact form errors (`lib/contact.ts`, `components/landing/contact-section.tsx`):
  - [ ] A 15-second timeout: "This is taking too long. Please try again."
  - [ ] An offline check before sending: "You're offline. Your message is still here."
  - [ ] Every error message ends with an `mailto:` link to email us directly.
  - [ ] The typed message survives a failure.
- [ ] `scripts/check-downloads.mjs`: checks every installer link in `hooks/use-platform.ts` and fails if any is a 404. Run it before launch and after each release.
- [ ] Verify: force an error in dev to see `error.tsx` and Try again. Check `global-error` in `next build && next start`. Test offline and blocked-request cases in DevTools.

### 6d. `feat/analytics`

- [ ] `lib/analytics.ts`: a `track(name, data?)` helper. It does nothing in dev, when the env var is missing, or when an ad blocker removes the script.
- [ ] `app/layout.tsx`:
  - Umami script, only when `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set, with `data-domains` limited to the production host.
  - `<SpeedInsights />` from `@vercel/speed-insights/next`.
- [ ] Events to track:
  - [ ] `download_click {build, os, placement}`: the hero, the closing banner, and the "Other platforms" list
  - [ ] `other_platforms_open`
  - [ ] `send_to_desktop` (mobile)
  - [ ] `faq_open {question}`: shows which questions people have and hints where the app confuses them
  - [ ] `section_view {section}`, once per visit: shows how far down the page people get
  - [ ] `nav_click {label}`
  - [ ] `contact_sent`, `contact_failed {reason}`
  - [ ] `not_found {path}`, `page_error`
- [ ] `scripts/download-stats.mjs` plus `npm run downloads`: downloads per file and per release from the GitHub API. Note: AppImage self-updates also count as downloads.
- [ ] Add `NEXT_PUBLIC_UMAMI_WEBSITE_ID` to `.env.example` and Vercel.
- [ ] `docs/ANALYTICS.md`: every event and what it means, the Umami funnel (pageview → `section_view: download` → `download_click`), and what to check each week.
- [ ] Security headers (section 2): allow `cloud.umami.is`, `api-gateway.umami.dev` and the Vercel Insights endpoints in the CSP.
- [ ] Verify: on a Vercel preview, every event shows up in Umami's realtime view. Nothing is counted from localhost, and DevTools shows **no cookies**.

### 6e. `feat/contact-emails`

**Phase A, now (Web3Forms stays):**
- [ ] Add triage fields to each message: the page it was sent from, browser + OS, and a local timestamp. Keep the `[PAWSE] <subject>` subject line and the reply-to set to the visitor.
- [ ] `docs/CONTACT_EMAILS.md`:
  - a Gmail filter (`from:(web3forms) subject:"[PAWSE]"`) that never sends to spam, applies the label `PAWSE/Contact` and stars the message
  - a short reply template
  - a note about the free-plan cap of about 250 messages a month
- [ ] Send one real test message and check the label and filter.

**Phase B, once the domain exists (it needs DNS for SPF/DKIM):**
- [ ] `app/api/contact/route.ts`: sends through Resend with a plain `fetch` and a server-only `RESEND_API_KEY`. Resend's free plan is 3,000 emails a month, 100 a day. The route:
  - [ ] validates the fields
  - [ ] checks the honeypot and rejects forms filled in under 3 seconds
  - [ ] applies a best-effort rate limit per IP
  - [ ] sends the **team notification** to `pawseapp.team@gmail.com`, with reply-to set to the visitor
  - [ ] sends the **visitor confirmation** from `PAWSE <hello@<domain>>`: a branded HTML email plus a plain-text version, which repeats their message and says when to expect a reply
- [ ] Point `sendContactMessage` in `lib/contact.ts` at `/api/contact`; the form UI doesn't change. Remove Web3Forms and its env var.
- [ ] Privacy handoff: Resend replaces Web3Forms.
- [ ] Verify: both emails arrive, and the visitor's copy lands in the inbox, not spam (check with mail-tester.com).

---

### Status log

| Date | Item | Note |
| --- | --- | --- |
| 2026-11-28 | — | Checklist created. Type check and lint pass on `feat/hero-refinements`. |
| 2026-11-28 | 6 | Planned cookies, error states, contact emails and analytics. Picked Umami + Speed Insights + GitHub counts; the site stays cookieless. |
