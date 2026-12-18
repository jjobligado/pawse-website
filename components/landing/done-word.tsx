"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * "Done" in the hero headline, with the completed-session fish from the app.
 *
 * The fish hop up onto the tops of the letters, each with its own tilt and
 * height, with an uneven stagger so they read as a little school rather than a
 * row. Most rest just above the capital's height; the "low" ones drop down to
 * sit just over the shorter letters under them (o, n, e), so the school is
 * uneven rather than a straight line. Each low fish's height is measured from
 * the real tops of the letters under it, so it sits close but never touches
 * them, at every size. Where the line above reaches down into a fish's spot (the
 * "y" in "Way"; on phones, where the lines sit closer, any letter), the fish
 * moves sideways; a high fish drops to rest low only if no spot is clear at its
 * own height; failing that it is left out. Sized
 * in em (with an 8px floor), so they scale with the headline at every width.
 *
 * Colour: the app's own pastel fish (cream, lime, lilac), nudged per time of
 * day like "Done" is (--fish-1/2/3, --fish-eye from lib/sky-phase.ts) so they
 * stay light without melting into the sky behind them.
 *
 * - Colour on hover: they swap their pastels for the PAWSE letters' colours (P, A, W, S, E, left to right).
 * - Mouse: hover shows them (gated to `(hover: hover) and (pointer: fine)` so a
 *   tap never leaves a stuck hover). Moving away sinks them back, faster than
 *   they rose.
 * - Touch: there's no hover, so the leap plays once by itself after the
 *   headline has settled, and tapping "Done" plays it again.
 * - Reduced motion: no auto-play; hover/tap fades the fish in place.
 *
 * Motion lives in globals.css (.done-word / .done-fish): CSS transitions, so a
 * hover that ends mid-leap reverses smoothly from where the fish are.
 */

// x: preferred spot over the word (% of its width). lift: extra height above the
// cap tops (em). low: drop down to just above the letters under it instead (lift
// is then ignored), aiming for `gap` (em) above them where there is room. tone: which of the three time-of-day shades (ginger, tuxedo, void).
const FISH = [
    { x: 6, lift: 0.01, low: false, gap: 0, rot: -5, delay: 0, tone: 1, flip: false, swim: "animate-fish-swim-1" },
    { x: 29, lift: 0, low: true, gap: 0.09, rot: 4, delay: 70, tone: 2, flip: true, swim: "animate-fish-swim-2" },
    { x: 46, lift: 0.01, low: false, gap: 0, rot: -5, delay: 30, tone: 3, flip: false, swim: "animate-fish-swim-3" },
    { x: 64, lift: 0, low: true, gap: 0.07, rot: -3, delay: 110, tone: 1, flip: true, swim: "animate-fish-swim-4" },
    { x: 88, lift: 0.01, low: false, gap: 0, rot: 5, delay: 150, tone: 2, flip: false, swim: "animate-fish-swim-5" },
] as const;

/** Fish width (em of the headline; height is half), with a floor so phones still read them. */
const FISH_EM = 0.28;
const FISH_MIN_PX = 8;
/** Clearance kept beside a letter of the line above (em), and below it (px, or em if larger). */
const DESCENDER_PAD = 0.04;
const ABOVE_GAP_PX = 0.3;
const ABOVE_GAP_EM = 0.01;
/**
 * Gap (em) between a low fish and the letter tops under it: its own `gap` where
 * there is room, closing down to LOW_GAP_MIN (in steps) where the line above sits close.
 */
const LOW_GAP_MIN = 0.02;
const LOW_GAP_STEP = 0.005;
/** Room (em) a low fish keeps beside the ink of a taller letter next to it (the D). */
const SIDE_GAP = 0.02;
/** Room (px) for the swim loop's bob (1.2px each way, see fish-swim-gentle). */
const SWIM_PX = 1.2;
/**
 * Where a resting fish's bottom sits, as set in globals.css (.done-fish): top
 * 0.12em, lifted by 0.07em plus its --rise. "Done" itself rises 0.05em as the
 * fish leap.
 */
const FISH_BASE_EM = 0.12 - 0.07;
const WORD_RISE_EM = 0.05;

/** How long a tap / auto-play keeps the fish up before they sink back. */
const SHOW_MS = 1800;
/** Auto-play on touch: after the headline, colour and underline have landed. */
const AUTO_PLAY_DELAY_MS = 1600;

/** The app's completed-session fish, as 14×7 pixel art, facing right. */
function FishPixels({ flip }: { flip: boolean }) {
    return (
        <svg
            viewBox="1 5 14 7"
            shapeRendering="crispEdges"
            className={`block w-[max(8px,0.28em)] h-auto overflow-visible drop-shadow-[0_0.04em_0.05em_rgba(0,0,0,0.16)] ${flip ? "-scale-x-100" : ""}`}
        >
            <path
                fill="currentColor"
                d="M8 5h3v1H8zM3 6h1v1H3zM6 6h7v1H6zM2 7h9v1H2zM12 7h2v1h-2zM1 8h14v1H1zM2 9h12v1H2zM3 10h1v1H3zM6 10h7v1H6zM8 11h3v1H8z"
            />
            <path fill="var(--fish-eye, #232421)" d="M11 7h1v1h-1z" />
        </svg>
    );
}

/** Where one fish goes: px from the word's left edge, and its --rise (px), or null to leave it out. */
type Spot = { x: number; rise: number } | null;

/** Glyph ink measurements (px) for the font of `el`. */
function glyphMetrics(el: Element) {
    const cs = getComputedStyle(el);
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return {
        /** Distance from the top of a text range's box down to its baseline. */
        lineAscent: ctx.measureText("D").fontBoundingBoxAscent,
        /** A glyph's ink above and below the baseline, and left and right of its start. */
        ink: (ch: string) => {
            const m = ctx.measureText(ch);
            return { up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent, left: -m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight };
        },
    };
}

/**
 * Where each fish goes, or null to leave it out. Heights come from the real
 * glyphs: a low fish sits its own gap above the tallest letter under it (allowing for
 * its tilt and swim), or as much of that as the line above leaves room for. Descenders in the line above block a fish only where they
 * reach down to it; a blocked fish moves to the nearest free spot (beside what
 * blocks it, else anywhere over the word), so every fish finds a place wherever
 * the word has room for it.
 */
function placeFish(word: HTMLElement, root: HTMLElement): Spot[] | null {
    const h1 = root.closest("h1");
    if (!h1) return null;
    const box = word.getBoundingClientRect();
    if (box.width === 0) return null;
    const rootBox = root.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(word).fontSize) || 16;
    const fishW = Math.max(FISH_MIN_PX, FISH_EM * em);
    const fishH = fishW / 2;
    const half = fishW / 2;
    const pad = DESCENDER_PAD * em;
    const below = Math.max(ABOVE_GAP_PX, ABOVE_GAP_EM * em);
    const range = document.createRange();

    // Letter tops of "Done" (px below the root's top, at rest). Measured against the
    // word's own box, which may be mid-rise, then placed by its untransformed offset.
    const own = glyphMetrics(word);
    const text = word.firstChild;
    if (!own || !text || text.nodeType !== Node.TEXT_NODE) return null;
    // Each letter's box (its advance) and the columns its ink actually covers.
    const letters: { left: number; right: number; inkLeft: number; inkRight: number; top: number }[] = [];
    const chars = text.textContent ?? "";
    for (let i = 0; i < chars.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const r = range.getBoundingClientRect();
        const ink = own.ink(chars[i]);
        const baseline = r.top - box.top + word.offsetTop + own.lineAscent;
        const start = r.left - box.left;
        letters.push({ left: start, right: r.right - box.left, inkLeft: start + ink.left, inkRight: start + ink.right, top: baseline - ink.up });
    }

    // Letters of the line above: their columns, and how far down their ink reaches
    // (a descender like the "y" in "Way" most; on phones the lines sit so close
    // that even the bottoms of ordinary letters matter).
    const blocked: { a: number; b: number; bottom: number }[] = [];
    const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (root.contains(node)) continue;
        const content = node.textContent ?? "";
        const metrics = node.parentElement ? glyphMetrics(node.parentElement) : null;
        if (!metrics) continue;
        for (let i = 0; i < content.length; i++) {
            if (!content[i].trim()) continue;
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const r = range.getBoundingClientRect();
            // Only the line directly above "Done", and only where it overlaps the word.
            if (r.bottom > box.top + em * 0.2 || r.bottom < box.top - em * 0.6) continue;
            if (r.right < box.left - fishW || r.left > box.right + fishW) continue;
            const bottom = r.top - rootBox.top + metrics.lineAscent + metrics.ink(content[i]).down;
            blocked.push({ a: r.left - box.left - pad, b: r.right - box.left + pad, bottom: bottom + below });
        }
    }

    // How far right a fish's centre may go: past the word, over its own right padding,
    // with up to half the fish hanging into the open space beyond.
    const reach = box.width + (parseFloat(getComputedStyle(root).paddingRight) || 0) + half;
    // Fish at the same height keep a whole fish-width (and a pixel) apart, so they never overlap.
    const spacing = fishW + 1;
    const placed: { x: number; top: number; bottom: number }[] = [];
    const place = (f: (typeof FISH)[number]): Spot => {
        const tilt = half * Math.sin((Math.abs(f.rot) * Math.PI) / 180);
        // The fish's --rise (px) at a given spot, resting high, or low with a given gap.
        const riseAt = (cx: number, low: boolean, gap: number = f.gap) => {
            if (!low) return f.lift * em;
            const under = letters.filter((l) => l.inkRight > cx - half && l.inkLeft < cx + half);
            if (!under.length) return f.lift * em;
            const tallest = Math.min(...under.map((l) => l.top)) - WORD_RISE_EM * em;
            // Its lowest point (dipped by the tilt and the swim) stays `gap` above them.
            return FISH_BASE_EM * em + tilt + SWIM_PX + gap * em - tallest;
        };
        // The band (px below the root's top) the fish fills while up, tilt and swim included.
        const band = (rise: number) => {
            const bottom = FISH_BASE_EM * em - rise + tilt + SWIM_PX;
            return { bottom, top: bottom - fishH - 2 * tilt - 2 * SWIM_PX };
        };
        const clearAt = (cx: number, low: boolean, gap?: number) => {
            const { top } = band(riseAt(cx, low, gap));
            return blocked.every((d) => cx + half <= d.a || cx - half >= d.b || d.bottom <= top);
        };
        // A low fish rests as high as it can (up to its gap) while staying clear of the
        // line above; the gap it gets, or undefined if even LOW_GAP_MIN is blocked.
        const lowGap = (cx: number) => {
            for (let g = f.gap; g >= LOW_GAP_MIN - 1e-9; g -= LOW_GAP_STEP) if (clearAt(cx, true, g)) return g;
            return undefined;
        };
        const riseFor = (cx: number, low: boolean) => riseAt(cx, low, low ? lowGap(cx) : undefined);
        // Clear of the letters, over the word (or over the empty padding after it), and
        // not piled onto a fish already placed at the same height.
        const free = (cx: number, low: boolean) => {
            if (cx < 0 || cx > reach) return false;
            if (low ? lowGap(cx) === undefined : !clearAt(cx, false)) return false;
            const me = band(riseFor(cx, low));
            return !placed.some((p) => Math.abs(p.x - cx) < spacing && p.top < me.bottom && me.top < p.bottom);
        };

        let want = (f.x / 100) * box.width;
        if (f.low) {
            // Keep a low fish off any taller letter beside the one it sits over (the D),
            // so it never has to climb to that letter's height.
            const host = letters.find((l) => want >= l.left && want <= l.right);
            const side = SIDE_GAP * em;
            for (const l of letters) {
                if (!host || l === host || l.top >= host.top - 0.5) continue;
                if (l.inkRight <= host.left + 0.01) want = Math.max(want, l.inkRight + half + side);
                else if (l.inkLeft >= host.right - 0.01) want = Math.min(want, l.inkLeft - half - side);
            }
        }
        // At its own height: its spot; else just past either side of what blocks it;
        // else the nearest free spot anywhere over the word. Only if nothing at its
        // own height is free does a high fish rest low (keeping the school uneven).
        const nearest = (cs: number[]) => cs.sort((p, q) => Math.abs(p - want) - Math.abs(q - want))[0];
        const sweep = Array.from({ length: Math.floor(reach) + 1 }, (_, i) => i);
        let spot: { cx: number; low: boolean } | undefined;
        for (const low of f.low ? [true] : [false, true]) {
            if (free(want, low)) spot = { cx: want, low };
            else {
                const edge = nearest(blocked.flatMap((d) => [d.a - half, d.b + half]).filter((c) => free(c, low)));
                const cx = edge ?? nearest(sweep.filter((c) => free(c, low)));
                if (cx !== undefined) spot = { cx, low };
            }
            if (spot) break;
        }
        if (!spot) return null;
        const rise = riseFor(spot.cx, spot.low);
        placed.push({ x: spot.cx, ...band(rise) });
        return { x: spot.cx, rise };
    };
    // The low fish take their places first, so the others work around them.
    const spots: Spot[] = FISH.map(() => null);
    FISH.forEach((f, i) => f.low && (spots[i] = place(f)));
    FISH.forEach((f, i) => !f.low && (spots[i] = place(f)));
    return spots;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function DoneWord() {
    const [leaping, setLeaping] = useState(false);
    const [spots, setSpots] = useState<Spot[] | null>(null);
    const rootRef = useRef<HTMLSpanElement>(null);
    const wordRef = useRef<HTMLSpanElement>(null);
    const hideTimer = useRef<number | undefined>(undefined);
    const frame = useRef<number | undefined>(undefined);

    const measure = useCallback(() => {
        if (!rootRef.current || !wordRef.current) return;
        const next = placeFish(wordRef.current, rootRef.current);
        const same = (v: Spot, w: Spot) => (v === null || w === null ? v === w : Math.abs(v.x - w.x) < 0.5 && Math.abs(v.rise - w.rise) < 0.5);
        setSpots((prev) => (next && prev && next.length === prev.length && next.every((v, i) => same(v, prev[i])) ? prev : next));
    }, []);

    const play = useCallback(() => {
        measure();
        window.clearTimeout(hideTimer.current);
        if (frame.current) window.cancelAnimationFrame(frame.current);
        // Drop back first so a replay mid-leap restarts from the water line.
        setLeaping(false);
        frame.current = window.requestAnimationFrame(() => {
            setLeaping(true);
            hideTimer.current = window.setTimeout(() => setLeaping(false), SHOW_MS);
        });
    }, [measure]);

    // Re-place the fish whenever the headline reflows (fonts loading, resizing).
    useIsoLayoutEffect(() => {
        measure();
        const h1 = rootRef.current?.closest("h1");
        const observer = new ResizeObserver(() => measure());
        if (h1) observer.observe(h1);
        void document.fonts?.ready.then(measure);
        // The headline's lines slide in separately, so a measure taken during that
        // entrance is off: measure again as each of its animations ends.
        h1?.addEventListener("animationend", measure);
        return () => {
            observer.disconnect();
            h1?.removeEventListener("animationend", measure);
        };
    }, [measure]);

    useEffect(() => {
        const touch = window.matchMedia("(hover: none)").matches;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const auto = touch && !reduce ? window.setTimeout(play, AUTO_PLAY_DELAY_MS) : undefined;
        return () => {
            window.clearTimeout(auto);
            window.clearTimeout(hideTimer.current);
            if (frame.current) window.cancelAnimationFrame(frame.current);
        };
    }, [play]);

    return (
        <span
            ref={rootRef}
            data-leaping={leaping ? "true" : undefined}
            onClick={play}
            onPointerEnter={measure}
            className="done-word relative inline-block pr-[0.2em] animate-hero-done cursor-pointer select-none before:absolute before:-inset-y-[0.35em] before:-inset-x-[0.25em] before:content-['']"
        >
            <span ref={wordRef} className="done-lift relative inline-block">
                Done
                <span
                    aria-hidden="true"
                    className="done-underline absolute left-[0.06em] right-[0.06em] bottom-[calc(0.06em-5px)] h-[3px] md:h-[5px] bg-current animate-hero-done-line"
                />
            </span>

            {FISH.map((f, i) => {
                const spot = spots ? spots[i] : undefined;
                if (spot === null) return null;
                return (
                    <span
                        key={i}
                        aria-hidden="true"
                        className="done-fish"
                        style={
                            {
                                "--x": spot === undefined ? `${f.x}%` : `${spot.x.toFixed(1)}px`,
                                "--rise": spot === undefined ? `${f.lift}em` : `${spot.rise.toFixed(1)}px`,
                                "--rot": `${f.rot}deg`,
                                "--d": `${f.delay}ms`,
                                "--fish-c": `var(--fish-${f.tone})`,
                                // Hovered, fish i wears the colour of the i-th letter of PAWSE (lib/sky-phase.ts)
                                "--pawse-c": `var(--pawse-${i + 1})`,
                            } as React.CSSProperties
                        }
                    >
                        <span className={`block ${f.swim}`}>
                            <FishPixels flip={f.flip} />
                        </span>
                    </span>
                );
            })}
        </span>
    );
}
