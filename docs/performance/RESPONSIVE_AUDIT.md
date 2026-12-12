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
| 8 | Laptop cats dragged into other sections on scrollbar drags: they now fly inside the hero stage | `f25bcf4` |

## Open bugs

| # | Item | Status | Notes |
|---|------|--------|-------|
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
| 17 | Re-run `next build` after the last fixes | ✅ passed with the cat fix |

## Wrap-up

| # | Item | Status |
|---|------|--------|
| 18 | Uncommitted change in `docs/DOWNLOAD_SPEC.md`: one bullet lost its indent | 🟡 discard or keep |
| 19 | Merge `fix/responsive-audit` into `develop/landing-page` | 🔲 after the above |
| 20 | Optional: set `turbopack.root` to silence the stray lockfile warning | 🔲 |

## Cat flight (item 8)

Built option A (fly inside the hero stage). Option B (skip the jump on fast scrolls) is not built: add it only if a lag still shows when dragging the scrollbar by hand.
