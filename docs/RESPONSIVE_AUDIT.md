# Responsive audit tracker (`fix/responsive-audit`)

Last updated: Dec 12, 2026

Status key: ✅ done · 🔲 to do · 🟡 needs a decision

## Fixed

| # | Item | Commit |
|---|------|--------|
| 1 | Footer S read as an 8 on small screens (coarse grid) | `ea632ae` |
| 2 | Header cramped at 320px | `0627df8` |
| 3 | Download banner heading over the window bars on phones | `0627df8` |
| 4 | Small tap targets: Reduce Animations toggle, About social icons | `0627df8` |
| 5 | Hero subtitle running onto the window sashes on tablets | `e0e3b8a` |
| 6 | Footer S closing into an 8 (outline and shadow filling the gaps) | `b7d78d9` |
| 7 | Footer S missing its lower tail; now point-symmetrical | `2639b01` |

## Open bugs

| # | Item | Status | Notes |
|---|------|--------|-------|
| 8 | Laptop cats get dragged into other sections when the scrollbar is dragged | 🟡 pick an option | See "Cat flight options" below |
| 9 | Hero headline touches the window sashes at about 640px | 🟡 | Headline size change in the hero |
| 10 | To-do sticky note text looks cramped at about 740px | 🟡 | Text fit only; the wall is not being redesigned |

## Testing still to do

| # | Item | Status |
|---|------|--------|
| 11 | Firefox pass (needs Playwright's Firefox, about 80–100 MB) | 🟡 approve download |
| 12 | Real phone and tablet: touch, iOS Safari, landscape | 🔲 you, on your devices |
| 13 | Widths between 360–414px and 414–568px | 🔲 |
| 14 | Footer wordmark hop and click animation on small screens | 🔲 |
| 15 | Header menu popover on small screens | 🔲 |
| 16 | Visual check of the tap-target changes (About, footer) | 🔲 |
| 17 | Re-run `next build` after the last fixes | 🔲 |

## Wrap-up

| # | Item | Status |
|---|------|--------|
| 18 | Uncommitted change in `docs/DOWNLOAD_SPEC.md`: one bullet lost its indent | 🟡 discard or keep |
| 19 | Merge `fix/responsive-audit` into `develop/landing-page` | 🔲 after the above |
| 20 | Optional: set `turbopack.root` to silence the stray lockfile warning | 🔲 |

## Cat flight options (item 8)

Cause (from the code, `components/landing/laptop-popouts.tsx`): the cats in the air are `position: fixed`, so they are pinned to the screen and only follow the laptop when the script updates them. Dragging the scrollbar scrolls faster than that.

| Option | What it does | Trade-off |
|--------|--------------|-----------|
| A. Fly inside the hero stage (recommended) | Flying cats live in the same box as the laptop and desk, so the browser scrolls them together | Small change; needs a check that the arc still layers above laptop and desk |
| B. Skip the flight on fast scrolls | Past a speed limit, cats snap straight to their spot or into the icon | Very small; a slow enough drag can still show a lag |
| C. Hide cats once the laptop is mostly off screen | Cats vanish mid-flight | Small; hides the symptom late |
| D. Slow or lock scrolling during the flight | Visitor cannot outrun the cats | Feels broken; not advised |

Recommendation: **A**, with **B** added as a safety net.
