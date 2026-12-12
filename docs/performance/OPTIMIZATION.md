# PAWSE website optimization: bug list and fix plan

Approved 2026-12-11, branch `website-optimization`. #1 (downloads) is on hold: the GitHub release will be attached separately.

## Context
A teammate found the Vercel site laggy, especially in the window-to-desk scroll: it stutters, seems to stop, and sometimes looks broken. You want every experience problem listed with a fix, a fallback for weak devices and unstable internet, and a way to skip the animation. Nothing is changed until you approve.

## What I measured (live site, desktop Chrome, 12 cores, 16 GB)
Absolute numbers may be a bit worse than a normal tab because the browser was automated.

| Check | Result |
|---|---|
| Scrolling through the hero | median **83 ms per frame (~12 fps)**, p95 200 ms. Smooth is 16 ms |
| One `--pitch` update (written every frame) | **~48 ms** of style recalculation |
| One window-sky `--look` update | **~24 ms** |
| Same scroll with the sky hidden | about twice as fast |
| Page size | 11,700 elements, 8,200 SVG rects, 147 running animations, HTML 1.36 MB (93 KB compressed) |
| Opening `/#faq` directly | FAQ is **not on screen** (1058 px down, screen is 732 px) |
| Download links (all 4) | **404**: the releases repo has no published release |

Images (under 1 MB) and JavaScript (255 KB compressed) are not the cause. The cause is how much the browser redraws on each scroll step.

## Bugs and fixes

Evidence: **M** = measured or confirmed, **C** = read in the code, needs a device check.
Severity: **P0** breaks the visit, **P1** clearly hurts, **P2** polish.

### A. Downloads (most urgent, not lag)
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 1 | P0 | M | Every download button leads to a GitHub 404 | Publish a release with `PawseSetup.exe`, `Pawse.dmg`, `Pawse.AppImage`, `Pawse.deb` (your side). Until a file exists, show "Coming soon" for it instead of a dead link |

### B. Scroll lag in the window-to-desk section
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 2 | P0 | M | `--pitch` and `--mat-sink` are set on the whole hero, so ~1,800 elements are re-styled every frame (`hero-section.tsx`) | Write the transform only to the 4 or so elements that tilt or sink |
| 3 | P0 | M | `--look` variables re-style the ~1,100 elements of the sky every frame (`hero-scene.tsx`) | Set `translate` only on the ~15 layers that move |
| 4 | P0 | M | Thousands of one-pixel rects (9 skylines, pixel art; How It Works alone is 5,200 elements) | Make `PixelArt` and the skyline emit one `<path>` per colour. Same look, a small fraction of the elements |
| 5 | P0 | C | The "held still" scene is faked by moving it in JavaScript against the scroll. When the browser scrolls first (touch, scrollbar drag, busy CPU), the scene shakes or jumps | Hold it with CSS `position: sticky`; JavaScript only drives the animation progress |
| 6 | P1 | C | The "stopping" is partly by design: roughly 1,000 px of scroll where the scene barely moves, which looks frozen when frames drop | Cut the hold to about 40% of today's and keep something visibly moving |
| 7 | P1 | C | Blur and `border-radius` of the laptop shadow change every frame, forcing a repaint | Animate only `transform` and `opacity` (cross-fade two ready-made shadows) |
| 8 | P1 | C | Smooth-scroll library runs wheel scrolling on the main thread, so any busy moment freezes scrolling itself | Use native scrolling on weak devices; re-test whether it is worth keeping at all after 2 to 5 |
| 9 | P1 | C | Laptop screen show starts mid-scroll and re-renders 25 times a second | Start it only once scrolling pauses; update only the parts that change |
| 10 | P2 | C | Desk light uses 3 large SVG blurs and a blend mode. No difference on my machine, may matter on weak GPUs | Replace with soft gradients if still costly after re-measuring |
| 11 | P2 | M | Animations keep running in windows that are off screen (hero, download banner, footer) | Pause them when off screen |

### C. Skipping past the animation
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 12 | P1 | C | No way to skip; visitors must scroll through the whole sequence | A small "Skip" button while the scene is held, jumping to How It Works |
| 13 | P1 | C | Nav clicks fly through the animation, drawing every step (~1.4 s) | Jump instantly across the hero, then ease into the target |
| 14 | P1 | C | A fast fling still triggers the dust puff and laptop show on the way past | Trigger only if the visitor actually slows down there; set the final state otherwise |
| 15 | P0 | M | Links like `/#faq` land in the wrong place, because the hero grows after load (likely also reload and Back) | Reserve the final height in CSS so it never changes after load (comes with 5) |

### D. Weak devices (a "lite mode")
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 16 | P0 | C | Every device gets the full show; only the reduced-motion setting turns it off | One lite switch on `<html>`, reusing the existing reduced-motion static layout |
| 17 | P1 | C | No way to know a device is struggling | Turn lite on for: reduced motion, data saver, 2G, 4 GB memory or less, 4 cores or fewer, or slow frames measured while scrolling. Remember it for the next visit |
| 18 | P2 | C | Visitors cannot choose | "Reduce animations" toggle in the footer |
| 19 | P1 | C | On phones, the address bar hiding fires a resize that recalculates the page height mid-scroll, causing jumps | Ignore height-only resizes on touch; use stable `svh` units |

Memory and core hints do not exist in every browser (Safari in particular), so the live frame check is the backstop. It never rearranges the section the visitor is currently looking at.

### E. Slow or unstable internet
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 20 | P1 | C | Before JavaScript arrives (or if it fails), the hero has a large empty gap and an unfinished desk scene, then jumps | The default HTML is the static, complete layout; animation is switched on only once JavaScript is ready |
| 21 | P1 | C | No error screen: a failed script load on a flaky connection can leave a blank or broken page | Add `app/error.tsx` and `app/global-error.tsx` with Retry and a plain download link |
| 22 | P1 | C | Contact form has no time limit, so it can sit on "Sending" for a very long time | 15 s timeout, offline message, keep what was typed, offer the email link |
| 23 | P2 | C | The page is heavy to parse on slow phones | Solved mostly by 4; render below-the-fold sections with `content-visibility: auto` |

I do not recommend an offline mode (service worker): it adds risk of visitors seeing stale pages, for little gain on a one-visit landing page.

### F. Other experience issues
| # | Sev | Ev | Problem | Fix |
|---|---|---|---|---|
| 24 | P2 | C | Phones and tablets have no menu; section links are only in the footer | Compact header menu |
| 25 | P2 | C | Long page with no way back up | "Back to top" button |
| 26 | P2 | M | No share image, so shared links show no preview picture | Add `app/opengraph-image.png` (needs artwork) |

**Not checked yet:** a real phone, Safari, Firefox, screen readers, throttled network. I'll test what I can in Phase 1 and ask you or your teammate for the real-device checks. New findings get added to this list.

## Decisions for you (defaults apply if you just approve)
- **#1:** who publishes the release? Default: I add "Coming soon" fallbacks now.
- **#6:** default is to shorten the hold, keeping the laptop spotlight.
- **#5:** this is the biggest and riskiest change (it reworks the hero choreography). Default: do it, matching the current look.
- **#24 to 26:** new UI rather than fixes. Default: leave for last, and skip any you do not want.

## Phases (after approval)
0. Create `website-optimization` from `develop/landing-page`. Save this list as `docs/performance/OPTIMIZATION.md`.
1. **Baseline and downloads:** repeatable scroll-timing script, #1.
2. **Cheap, large speed wins:** #2, #3, #4, #7, #11, then re-measure.
3. **Rebuild the hold:** #5, #6, #15, #19, #20.
4. **Skip and fast scroll:** #12, #13, #14, #9.
5. **Lite mode:** #16, #17, #18, #8, #10.
6. **Network resilience:** #21, #22, #23.
7. **Extras you approve:** #24, #25, #26.

One commit per fix, a short update after each, and you check the visuals before the next phase. Nothing is pushed or merged unless you ask.

## Key files
- `components/landing/hero-section.tsx`, `hero-scene.tsx`, `laptop-desktop.tsx`, `laptop-show.ts`
- `components/smooth-scroll-provider.tsx`, `lib/smooth-scroll.ts`
- `app/layout.tsx` (head script for the lite switch, same pattern as the sky script), `app/globals.css`
- `components/landing/contact-section.tsx`, `lib/contact.ts`, `hooks/use-platform.ts`
- New: `app/error.tsx`, `app/global-error.tsx`

Read the matching guide in `node_modules/next/dist/docs/` before writing code (per `AGENTS.md`).

## Verification
- `npm run lint` and `npm run build` after each phase.
- Scroll timing on a production build: target median at or under 17 ms and p95 under 33 ms on this machine, and re-check at 4x CPU slowdown.
- Lighthouse budget from `docs/performance/PERFORMANCE_BASELINE.md`: mobile 90+, desktop 95+, no layout shift.
- Manual: `/#faq` and reload mid-page land correctly; Skip and nav jumps work; JavaScript off, offline form submit, reduced motion and lite mode all show a complete page.
- Your teammate retries on the device that lagged.

## Progress

### Phases 0 to 2 (done, waiting for a visual check)
Fixed: #2, #3, #4, #7, #11. Measured with `scripts/scroll-timing.mjs` on a local production build, headless Chrome.

| Hero scroll | Before | After |
|---|---|---|
| 1366x768, median / p95 frame | 84 / 217 ms | 17 / 67 to 83 ms |
| 1366x768, CPU 4x slower, median / p95 | 1183 / 2817 ms | 117 / 217 to 300 ms |
| Elements / SVG rects | 11,577 / 8,190 | 3,888 / 201 |

Not yet at target: p95 should be under 33 ms, and slow processors still struggle (phases 3 and 5).
On hold: #1 (the GitHub release will be attached).

### Phase 3 (done, waiting for a visual check)
Fixed: #5, #6, #15, #19, #20.

- The held scene now uses CSS `position: sticky`. Before the hold was shortened, laptop, desk and window positions matched the old build at 262 scroll points across four screen sizes.
- The hold (the lean) is now 40% as long. At 1366x768, How It Works starts about 430 px sooner.
- Frame timing varies a lot between runs on the test machine. Compared back to back: median 17 ms (unchanged); with the CPU 4x slower, 67 to 83 ms against 167 to 200 ms before; p95 at normal speed 130 to 150 ms against 100 to 150 ms, so still not at target.
- Without JavaScript the page is still and complete, but the keyboard deck overhangs the desk's front edge a little.
- Not tested on a real phone: touch scrolling and the address-bar behaviour.

### Phases 4 to 7 (done)
Fixed: #8, #9, #10, #12, #13, #14, #16, #17, #18, #21, #22, #24, #25, #26.

- #17: lite turns on for data saver, 2G, 4 GB memory or less, 4 cores or fewer, or two slow readings in a row while scrolling (remembered 7 days). This includes many ordinary budget laptops, and possibly some phones; the footer switch turns the full show back on.
- #23: parse weight was solved by #4. `content-visibility` was **not** added: guessed section heights would break deep links again.
- #26: `app/opengraph-image.png` is a capture of the hero, to be replaced by designed art if wanted.
- Not tested: the error screen (#21) in a real failure, a real contact send, real phones, Safari, Firefox.

Frame timing on the test machine swings widely (the same build measured 117 ms and 317 ms per frame at 4x CPU slowdown), so compare builds back to back only. The p95 target of 33 ms is still not met.

Still open: #1 (downloads, release to be attached).

## How lite mode works (reference)

Checked against the code on 2026-12-12. Source: `lib/motion.ts`, `components/footer-motion-toggle.tsx`.

**In one line:** the site automatically uses a lighter version on devices likely to struggle, and visitors can switch it in the footer.

### How the mode is chosen
Decided before the page appears, in this order:

1. **Reduced motion set on the device:** respected, and the footer link is hidden.
2. **The visitor used the footer link before:** their choice wins, even on a weak device.
3. **The device or connection looks weak:** lite (data saver, 2G, 4 GB of memory or less, 4 cores or fewer, or slow scrolling measured in the past 7 days).
4. **Otherwise:** full.

Not every browser reports these (Safari, for one), so a weak device can still get full at first.

### Footer link
It names the action, not the current state. Clicking saves the choice in that browser and reloads.

| Current mode | Link says |
| --- | --- |
| Full | Reduce Animations |
| Lite | Turn Animations On |

### Slow scrolling during a visit
On full, scrolling is watched. Under 25 frames a second for two checks in a row switches to lite: smooth scrolling and sky animations stop at once, and the link changes. The hero layout changes only on the next visit. Visitors who chose full are never switched.

### What lite turns off
- The hero's scroll-driven landing (shown still)
- Moving clouds, birds, plane, shooting stars and twinkling
- Parallax, smooth scrolling and the blurred light layers on the desk

The cats, app demos and paw trail do not check for lite, so they can still move. Decided 2026-12-12: leave as is.

### Unstable internet
Instability itself is not detected. Data saver and 2G are (where the browser reports them). If the app's JavaScript has not arrived within 8 seconds, the still hero shows instead of an empty gap; if it arrives later, the full version returns.

Not tested: real weak devices, real phones, Safari, Firefox.
