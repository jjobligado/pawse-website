/**
 * The hero's "room": a window onto the sky with a sill in front, and the
 * visitor's laptop peeking up from below. Pixel art is used for the view and the
 * sill's plant (clouds, sun, birds, skyline, plant); the room itself (frame,
 * sill, laptop) is drawn smooth, so the pixel world reads as the view outside.
 *
 * Every pixel graphic here is authored as a character grid and rendered as
 * crisp SVG rects, so it stays sharp at any size.
 */

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { DEFAULT_SKY_PHASE, SKY_PHASES, THEMES, isSkyPhase, type SkyPhase } from "@/lib/sky-phase";
import { onSmoothScroll } from "@/lib/smooth-scroll";
import { rectPath } from "@/lib/pixel-path";
import { isLite } from "@/lib/motion";
import { PAW } from "./paw-art";

type Palette = Record<string, string>;

/** Renders a character grid as pixel-perfect SVG. "." is transparent. */
/**
 * The laptop's keyboard, drawn like the app-introduction pubmat's (pawse-marketing, desk-scene.js keyboard()): a faint
 * well with real rows of cream keycaps (a short function row, staggered letter rows, wide shift / return / space,
 * and an arrow cluster with half-height up and down keys), in units where a key is 20 wide.
 */
const KEY_ROWS: { h: number; k: (number | "arrows")[] }[] = (() => {
    const n = (count: number) => Array<number>(count).fill(1);
    return [
        { h: 0.56, k: [1.5, ...n(12), 1.5] },
        { h: 1, k: [...n(13), 2] },
        { h: 1, k: [1.5, ...n(12), 1.5] },
        { h: 1, k: [1.75, ...n(11), 2.25] },
        { h: 1, k: [2.25, ...n(10), 2.75] },
        { h: 1, k: [1.25, 1.25, 1.25, 1.25, 5.75, 1.25, 1.25, "arrows"] },
    ];
})();
const KEYS = (() => {
    const U = 20;
    const G = 2.2;
    const caps: { x: number; y: number; w: number; h: number; r: number }[] = [];
    let y = 0.35;
    for (const row of KEY_ROWS) {
        let x = 0.35;
        const h = row.h * U;
        for (const k of row.k) {
            if (k === "arrows") {
                const aw = (1.75 * U) / 3;
                for (const [c, o, f] of [[0, 0, 1], [1, 0, 0.5], [1, 0.5, 0.5], [2, 0, 1]]) {
                    caps.push({ x: x + c * aw + G / 2, y: y + o * h + G / 2, w: aw - G, h: h * f - G, r: 2.4 });
                }
                x += 1.75 * U;
            } else {
                caps.push({ x: x + G / 2, y: y + G / 2, w: k * U - G, h: h - G, r: 2.6 });
                x += k * U;
            }
        }
        y += h;
    }
    return { caps, w: 15 * U + 0.7, h: y + 0.35 };
})();

function DeckKeys() {
    return (
        <svg viewBox={`0 0 ${KEYS.w} ${KEYS.h.toFixed(1)}`} className="absolute left-[6%] top-[5%] w-[88%] overflow-visible" aria-hidden="true">
            {/* A soft well, with each key shaded under its lower edge and softly outlined, in the laptop's own cream */}
            <rect width={KEYS.w} height={KEYS.h} rx={7} fill="rgb(120 100 80/0.16)" />
            <g fill="rgb(120 100 80/0.3)">
                {KEYS.caps.map((c, i) => (
                    <rect key={i} x={c.x.toFixed(1)} y={(c.y + 0.9).toFixed(1)} width={c.w.toFixed(1)} height={c.h.toFixed(1)} rx={c.r} />
                ))}
            </g>
            <g fill="#F0EBE1" stroke="rgb(120 100 80/0.28)" strokeWidth={0.5}>
                {KEYS.caps.map((c, i) => (
                    <rect key={i} x={c.x.toFixed(1)} y={c.y.toFixed(1)} width={c.w.toFixed(1)} height={c.h.toFixed(1)} rx={c.r} />
                ))}
            </g>
        </svg>
    );
}

export function PixelArt({
    rows,
    palette,
    className,
    title,
    smooth,
}: {
    rows: readonly string[];
    palette: Palette;
    className?: string;
    title?: string;
    /** Anti-alias the edges: for art drawn so small that snapping to whole pixels would drop cells. */
    smooth?: boolean;
}) {
    const width = rows[0].length;
    const height = rows.length;
    // One path per colour: the pixel runs of each, in the order the colours first appear.
    const paths = new Map<string, string>();
    rows.forEach((row, y) => {
        let x = 0;
        while (x < width) {
            const ch = row[x];
            if (ch === "." || !palette[ch]) {
                x++;
                continue;
            }
            let run = 1;
            while (x + run < width && row[x + run] === ch) run++;
            const fill = palette[ch];
            paths.set(fill, (paths.get(fill) ?? "") + rectPath(x, y, run, 1));
            x += run;
        }
    });
    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            shapeRendering={smooth ? "geometricPrecision" : "crispEdges"}
            className={className}
            aria-hidden={title ? undefined : true}
            role={title ? "img" : undefined}
        >
            {title && <title>{title}</title>}
            {Array.from(paths, ([fill, d]) =>
                fill.startsWith("var(") ? <path key={fill} d={d} style={{ fill }} /> : <path key={fill} d={d} fill={fill} />,
            )}
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/* Sky                                                                 */
/* ------------------------------------------------------------------ */

const CLOUD_LARGE = [
    "..........WWWWW.............",
    "........WWWWWWWWW...........",
    "...WWW.WWWWWWWWWWW..WWWW....",
    "..WWWWWWWWWWWWWWWWWWWWWWWW..",
    ".WWWWWWWWWWWWWWWWWWWWWWWWWW.",
    "WWWWWWWWWWWWWWWWWWWWWWWWWWWW",
    "SWWWWWWWWWWWWWWWWWWWWWWWWWWS",
    ".SSSSWWWWWWWWWWWWWWWWWWSSSS.",
    "....SSSSSSSSSSSSSSSSSSSS....",
] as const;

const CLOUD_SMALL = [
    ".....WWWW.......",
    "...WWWWWWWW.WW..",
    ".WWWWWWWWWWWWWW.",
    "WWWWWWWWWWWWWWWW",
    "SSWWWWWWWWWWWWSS",
    "..SSSSSSSSSSSS..",
] as const;

const SUN = [
    "....YYYYY....",
    "..YYYYYYYYY..",
    ".YYHHYYYYYYY.",
    ".YHHYYYYYYYY.",
    "YYHYYYYYYYYYY",
    "YYYYYYYYYYYYY",
    "YYYYYYYYYYYYY",
    "YYYYYYYYYYYYO",
    "YYYYYYYYYYYYO",
    ".YYYYYYYYYYO.",
    ".YYYYYYYYYOO.",
    "..YYYYYYYOO..",
    "....YYOOO....",
] as const;

/** A small airliner, nose to the right (it flies with the clouds). */
const PLANE = [
    "B............",
    "BB.....W.....",
    "BBBBBBBBBBBB.",
    ".BBBBBBBBBBBB",
    "......BB.....",
] as const;

const BIRD_UP = ["B...B", ".B.B.", "..B.."] as const;
const BIRD_DOWN = [".....", "BB.BB", "..B.."] as const;

/*
 * The town: three rows of flat silhouettes, back to front, kept deliberately
 * plain. Everything is on a whole-pixel grid (one unit is --u on screen: 3, 4
 * or 5px) and runs down past the bottom of the glass, so the outlines hold
 * however tall the window is. Every row is one continuous stepped outline; only
 * the nearest has windows, small squares in even columns, starting the same
 * distance under each roof. A row is only a few paths (one pattern fills every window), as a
 * shape per window made scrolling noticeably slower.
 */
const TOWN_COLS = 480; // wide enough for a 2400px window at 5px a unit
const TOWN_ROWS = 160; // how far down the walls go, in units
const SKYLINE_ROWS = 22; // the band the tallest rooftops stand in
/** Evening windows come on in this many steps. */
const LIGHT_STEPS = 12;
/** The front row's window grid: a square window in each cell (one cell a floor), four units of wall either side. */
const CELL_W = 5;
const CELL_H = 5;
const PANE = 2;
const PAD = 4;
/** Wall between a roof and the top floor's windows. */
const ROOF_GAP = 3;

interface RowStyle {
    seed: number;
    /** Lowest roof above the row's base, in units; roofs go up from it in steps of two. */
    base: number;
    /** Share of the hero's --sky-lift this row stands on, so tall windows show tiers of roofs. */
    lift: number;
}

const ROWS = {
    back: { seed: 23, base: 12, lift: 1 },
    mid: { seed: 61, base: 8, lift: 0.76 },
    front: { seed: 7, base: 9, lift: 0.46 },
} satisfies Record<string, RowStyle>;

type TownRow = keyof typeof ROWS;

/** A repeatable 0..1 for a few integers, so the town is the same on every visit. */
function hash(a: number, b: number, c: number) {
    let n = (Math.imul(a + 1, 374761393) + Math.imul(b + 1, 668265263) + Math.imul(c + 1, 2147483647)) >>> 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function buildRow({ seed, base }: RowStyle, windowed: boolean) {
    let walls = "";
    let windows = "";
    let lower = "";
    const steps = Array.from({ length: LIGHT_STEPS }, () => "");
    let x = 0;
    let level = 0;
    for (let i = 0; x < TOWN_COLS; i++) {
        const across = 2 + Math.floor(hash(seed, i, 1) * 2);
        // Front buildings are sized to their windows, a whole number of cells wide
        const width = windowed ? (across + 1) * CELL_W : 8 + 2 * Math.floor(hash(seed, i, 1) * 4);
        // Never the same height as the neighbour, so each building reads on its own.
        // The front row steps by whole floors, so all its windows share one grid.
        const levels = windowed ? 3 : 4;
        level = (level + 1 + Math.floor(hash(seed, i, 2) * (levels - 1))) % levels;
        const top = SKYLINE_ROWS - base - level * (windowed ? CELL_H : 2);
        walls += rectPath(x, top, width, TOWN_ROWS - top);
        // A few step in at the top
        if (hash(seed, i, 3) < 0.25) walls += rectPath(x + 2, top - 2, width - 4, 2);
        if (windowed) {
            const inner = across * CELL_W - (CELL_W - PANE);
            const first = top + ROOF_GAP;
            windows += rectPath(x + PAD, first, inner, TOWN_ROWS - first);
            lower += rectPath(x + PAD, first + CELL_H * 3, inner, TOWN_ROWS - first - CELL_H * 3);
            for (let r = 0; r < 3; r++)
                for (let c = 0; c < across; c++)
                    if (hash(seed + r, i, c + 4) < 0.35)
                        steps[Math.floor(hash(seed + c, i, r + 9) * LIGHT_STEPS)] += rectPath(x + PAD + c * CELL_W, first + r * CELL_H, PANE, PANE);
        }
        x += width;
    }
    return { walls, windows, lower, steps };
}

const TOWN = { back: buildRow(ROWS.back, false), mid: buildRow(ROWS.mid, false), front: buildRow(ROWS.front, true) };

/* ------------------------------------------------------------------ */
/* Time of day                                                         */
/* ------------------------------------------------------------------ */

/*
 * The phase lives on <html data-sky> (set before the first paint, see
 * lib/sky-phase.ts), so everything below switches on it in CSS rather than
 * on a React value that only knows the real phase after hydration.
 */

/** Shows a per-phase layer only in its phase (crossfading when the phase changes). */
const SHOW_IN: Record<SkyPhase, string> = {
    dawn: "in-data-[sky=dawn]:opacity-100",
    morning: "in-data-[sky=morning]:opacity-100",
    day: "in-data-[sky=day]:opacity-100",
    dusk: "in-data-[sky=dusk]:opacity-100",
    night: "in-data-[sky=night]:opacity-100",
};

const CLOUD_PALETTE = { W: "var(--sky-cloud-w)", S: "var(--sky-cloud-s)" } as const;

function subscribePhase(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-sky"] });
    return () => observer.disconnect();
}

function getClientPhase(): SkyPhase {
    const phase = document.documentElement.dataset.sky;
    return isSkyPhase(phase) ? phase : DEFAULT_SKY_PHASE;
}

/**
 * The phase as a React value, for art drawn in script (the footer's canvases).
 * It reads <html data-sky>, but is "day" on the server and in the first client
 * render, so markup should switch on the attribute in CSS instead.
 */
export function useSkyPhase(): SkyPhase {
    return useSyncExternalStore(subscribePhase, getClientPhase, () => DEFAULT_SKY_PHASE);
}

export type { SkyPhase };

/* ------------------------------------------------------------------ */
/* Celestial bodies                                                    */
/* ------------------------------------------------------------------ */

const MOON = [
    "....MMMM...",
    "..MMMMM....",
    ".MMMMM.....",
    ".SMMM......",
    "SMMM.......",
    "SMMM.......",
    "SMMM.......",
    ".SMMM......",
    ".MMMMM.....",
    "..MMMMM....",
    "....MMMM...",
] as const;

const STAR = [".S.", "SSS", ".S."] as const;

/** Fixed spots across the upper sky (percent), with varied twinkle timing. */
const STARS = [
    { x: 9, y: 12, d: 0 }, { x: 18, y: 30, d: 1.2 }, { x: 27, y: 8, d: 2.1 }, { x: 34, y: 22, d: 0.6 },
    { x: 46, y: 6, d: 1.7 }, { x: 58, y: 14, d: 2.6 }, { x: 66, y: 28, d: 0.9 }, { x: 74, y: 9, d: 1.4 },
    { x: 81, y: 24, d: 2.3 }, { x: 88, y: 40, d: 0.3 }, { x: 4, y: 38, d: 1.9 }, { x: 52, y: 32, d: 2.9 },
] as const;

/*
 * Where the sun and moon sit: a point on a wide, flat-topped arc across the top
 * of the window, driven by --sun-t / --moon-t (0 at rise, 1 at set;
 * lib/sky-phase.ts). Each rises low on the right, climbs quickly, crosses the
 * top of the glass right to left over the hours, and sinks on the left, so its
 * place tells the time. Its height goes with the sixth power of the distance
 * from the middle of its time up (u = 2t - 1), so it only drops low near the
 * sides (by the open panels, clear of the copy). At its highest its centre sits
 * --sky-clear below the top of the glass: half the body plus whatever covers
 * the top (the frame head here, the dithered edge in the footer), so the whole
 * disc stays in view, and still above the headline.
 */
const arcPath = (t: string): React.CSSProperties =>
    ({
        "--u": `calc(2 * var(${t}, 0.5) - 1)`,
        "--u2": "calc(var(--u) * var(--u))",
        left: `calc(92% - 84% * var(${t}, 0.5))`,
        top: "calc(var(--sky-clear, 68px) + (50% - var(--sky-clear, 68px)) * var(--u2) * var(--u2) * var(--u2))",
    }) as React.CSSProperties;
const SUN_PATH = arcPath("--sun-t");
const MOON_PATH = arcPath("--moon-t");

/** Centres its children on a point of the sky. */
const CENTRED = "absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2";

const SUN_PALETTES: Partial<Record<SkyPhase, Palette>> = {
    dawn: { Y: "#FFB88E", H: "#FFDCC6", O: "#F2906E" },
    morning: { Y: "#FFD69C", H: "#FFF1D9", O: "#FFBC80" },
    day: { Y: "#FFE59A", H: "#FFF6D6", O: "#FFD27A" },
    dusk: { Y: "#FFB36B", H: "#FFD7A3", O: "#F28E4E" },
};

const show = (p: SkyPhase) => `opacity-0 ${SHOW_IN[p]}`;
const fade = "transition-opacity duration-1000 ease-out";

/** The sun (morning to dusk) and the moon (night), each on its arc, with its glow. */
function SunAndMoon() {
    const glow = (p: SkyPhase) => (
        <div
            key={p}
            className={`${CENTRED} w-[420px] h-[420px] rounded-full ${fade} ${show(p)}`}
            style={{ background: THEMES[p].glow }}
        />
    );
    return (
        <>
            {/* Sun: one body on its arc, its colour warming at morning and dusk (crossfaded) */}
            <div className="absolute w-0 h-0 will-change-[translate]" style={SUN_PATH} {...depth(10, "early", 0, true)}>
                {(["dawn", "morning", "day", "dusk"] as const).map(glow)}
                {(["dawn", "morning", "day", "dusk"] as const).map((p) => (
                    <PixelArt
                        key={p}
                        rows={SUN}
                        palette={SUN_PALETTES[p]!}
                        className={`hidden sm:block ${CENTRED} w-[65px] xl:w-[78px] h-auto ${fade} ${show(p)}`}
                    />
                ))}
            </div>

            {/* Night: the moon on its own arc (at dawn it is setting) */}
            <div className="absolute w-0 h-0 will-change-[translate]" style={MOON_PATH} {...depth(9.5, "lag", 0, true)}>
                {glow("night")}
                <div className={`${fade} ${show("night")} ${SHOW_IN.dawn}`}>
                    <PixelArt
                        rows={MOON}
                        palette={{ M: "#FFF3C9", S: "#EBD99E" }}
                        className={`hidden sm:block ${CENTRED} w-[46px] lg:w-[56px] h-auto`}
                    />
                </div>
            </div>
        </>
    );
}

/** Twinkling stars at night, fading with the first light at dawn. */
function Stars() {
    return (
        <div className={`${fade} ${show("night")} in-data-[sky=dawn]:opacity-40`}>
            {STARS.map((s, i) => (
                <span
                    key={i}
                    // Phones: only the stars near the edges, so none land on the headline.
                    className={`absolute animate-twinkle ${s.x > 14 && s.x < 86 ? "hidden sm:block" : ""}`}
                    style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}s` }}
                >
                    <PixelArt rows={STAR} palette={{ S: "#FFFBEA" }} className={i % 3 === 0 ? "w-[9px] h-auto" : "w-[6px] h-auto"} />
                </span>
            ))}
        </div>
    );
}

/*
 * Looking through the window from where you stand. Each window's look is 0 when the window is level with the middle of the screen, rising to
 * 1 as it scrolls up and away (you look up at it, from below) and falling to -1
 * while it is still low on the screen (you look down into it, from above).
 *
 * The sky itself holds still (it is the backdrop), and everything in front of
 * it moves on its own: each cloud, the birds, the sun, the moon, the hills, the
 * town and any visitor gets its own depth (how far it shifts, in cqh of the
 * window, at full look), its own response curve and, for a few, a small
 * sideways drift, so nothing slides as one block. Overall it still reads as
 * perspective: the farther a thing is, the more it shifts (the sun and the high
 * clouds most, the hills and town least, so the ground stays put).
 *
 * The curves (see useWindowLook):
 * - even:  the plain look, in step with the scroll;
 * - early: moves more while the window is near the middle of the screen;
 * - late:  moves less at first, then catches up toward the edges;
 * - lag:   the plain look, eased and capped, so it trails the scroll a touch;
 * - settle: for the ground (hills, town): moves most while the window is in
 *           view and comes to rest toward the edges, so the rooftops don't
 *           shift inside the thin strip left as the window enters or leaves.
 *
 * Anything new in the view should take a `depth()` of its own. Things on the
 * glass itself (prints, glints) are not in the view and do not shift.
 */
type Curve = "even" | "early" | "late" | "lag" | "settle";

/**
 * Marks one thing in the view with its depth (cqh), curve and sideways drift
 * (cqw); spread it on the element, and useWindowLook moves it. With `sinkOnly`
 * it only moves down, never up, for the sun and moon: an upward shift would push
 * them under the top of the window. Those ease in past the middle (see sink())
 * rather than starting with a kink.
 */
function depth(d: number, curve: Curve = "even", drift = 0, sinkOnly = false) {
    return { "data-depth": d, "data-curve": curve, "data-drift": drift, "data-sink": sinkOnly ? "" : undefined };
}

/**
 * How long (s) the lag curve takes to close most of the gap (time constant), and
 * the most it may trail the plain look. Lenis already smooths the page, so the lag is
 * kept short and capped: it adds a touch of give, never a glide after you stop.
 */
const LAG_TIME = 0.08;
const LAG_MAX = 0.05;

/**
 * For the sun and moon (which only sink): 0 above the middle, then a soft
 * quadratic start over SINK_EASE of look before following it at full rate,
 * so they ease into motion instead of starting with a jolt.
 */
const SINK_EASE = 0.2;
const sink = (x: number) => (x <= 0 ? 0 : x < SINK_EASE ? (x * x) / (2 * SINK_EASE) : x - SINK_EASE / 2);

/**
 * Moves everything marked with depth() inside `ref` to match the window's place
 * on the screen: the plain look and its curves in the frame the page moves, and
 * the lag curve easing after them in one rAF loop that stops once it has caught
 * up, so a still page costs nothing. Each layer's `translate` is written
 * directly: a variable on the sky would re-style everything in it every frame.
 *
 * The curves are blended with the plain look so no element ever moves much
 * faster or slower than the scroll (early: 1.5x at the middle, 0.5x at the
 * edges; late: 0.7x to 1.6x). Steeper curves made the sky skid on fast scrolls.
 */
function useWindowLook(ref: React.RefObject<HTMLDivElement | null>, fromRest: boolean) {
    useEffect(() => {
        const el = ref.current;
        if (!el || isLite() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let frame = 0;
        let lagFrame = 0;
        let lastTime = 0;
        let visible = false;
        let look = 0;
        let lag = 0;
        // The look the page loaded with, counted as zero (the hero's window only):
        // the view would otherwise jump by it as soon as the scroll script starts.
        let rest: number | null = null;
        const layers = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]"), (node) => ({
            node,
            d: Number(node.dataset.depth),
            curve: node.dataset.curve as Curve,
            drift: Number(node.dataset.drift),
            sinks: node.dataset.sink !== undefined,
        }));
        const shiftLayers = (curve: Curve, value: number) => {
            for (const layer of layers) {
                if (layer.curve !== curve) continue;
                const v = layer.sinks ? sink(value) : value;
                layer.node.style.translate = `${(v * layer.drift).toFixed(3)}cqw ${(v * layer.d).toFixed(3)}cqh`;
            }
        };
        const writeLag = () => shiftLayers("lag", lag);
        const ease = (now: number) => {
            // Time-based, so it behaves the same at 60Hz and 120Hz
            const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
            lastTime = now;
            lag += (look - lag) * (1 - Math.exp(-dt / LAG_TIME));
            lag = Math.min(look + LAG_MAX, Math.max(look - LAG_MAX, lag));
            const settled = Math.abs(look - lag) < 0.0005;
            if (settled) lag = look;
            writeLag();
            if (settled) {
                lagFrame = 0;
                lastTime = 0;
            } else lagFrame = requestAnimationFrame(ease);
        };
        const apply = () => {
            frame = 0;
            if (!visible) return;
            const rect = el.getBoundingClientRect();
            const half = window.innerHeight / 2;
            // -1 just below the screen, 0 centred, 1 just above it
            const raw = (half - (rect.top + rect.height / 2)) / (half + rect.height / 2);
            rest ??= fromRest && window.scrollY < 8 ? raw : 0;
            look = Math.min(1, Math.max(-1, raw - rest));
            const out = 1 - (1 - Math.abs(look)) ** 2;
            shiftLayers("even", look);
            shiftLayers("early", 0.5 * look + 0.5 * Math.sign(look) * out);
            shiftLayers("late", 0.7 * look + 0.3 * look ** 3);
            shiftLayers("settle", Math.sin((Math.PI / 2) * look));
            // Clamp the lag at once, so even a sudden jump never leaves it far behind
            const clamped = Math.min(look + LAG_MAX, Math.max(look - LAG_MAX, lag));
            if (clamped !== lag) {
                lag = clamped;
                writeLag();
            }
            if (!lagFrame) lagFrame = requestAnimationFrame(ease);
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(apply);
        };

        // Only track while near the screen
        const observer = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                // Clouds, birds and stars stop while the window is off screen (globals.css).
                el.toggleAttribute("data-offscreen", !visible);
                schedule();
            },
            { rootMargin: "100px 0px" },
        );
        observer.observe(el);

        // Move in the same frame as Lenis moves the page, so the view never lags the frame.
        // Deferred to a microtask so it runs after every other listener in that frame:
        // the hero moves the window itself from its own listener, and reading the
        // window's place before that measured last frame's position (the view then
        // jittered against the window, most near the edges, where the window moves fastest).
        const unsubscribe = onSmoothScroll(() => queueMicrotask(apply));
        window.addEventListener("scroll", schedule, { passive: true });
        // A resize moves the window's resting place: take it again
        const resize = () => {
            rest = null;
            schedule();
        };
        window.addEventListener("resize", resize);
        return () => {
            unsubscribe();
            observer.disconnect();
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", resize);
            if (frame) cancelAnimationFrame(frame);
            if (lagFrame) cancelAnimationFrame(lagFrame);
        };
    }, [ref, fromRest]);
}

/*
 * One row of the skyline. Each shifts by its own depth, so the rows slide past
 * each other as you scroll. It stands its share of --sky-lift above the bottom
 * of the glass (the hero raises the town clear of the laptop).
 */
const SKYLINE_DEPTH: Record<TownRow, number> = { back: 7, mid: 5.5, front: 4 };
/** How far each row rises as the page loads (hero-town-rise, globals.css). */
const SKYLINE_RISE: Record<TownRow, string> = { back: "10px", mid: "16px", front: "22px" };

/** Where the front row's window grid starts, down the drawing: every roof there is a whole floor apart. */
const GRID_Y = (SKYLINE_ROWS - ROWS.front.base + ROOF_GAP) % CELL_H;

function SkylineLayer({ row }: { row: TownRow }) {
    const { walls, windows, lower, steps } = TOWN[row];
    const id = useId();
    // Lower floors that light up: a few windows of a 4 x 4 block, on the same grid
    const lowerLit = [[0, 1], [2, 0], [3, 3], [1, 2]] as const;
    return (
        <div className="absolute inset-0 will-change-[translate]" {...depth(SKYLINE_DEPTH[row], "settle")}>
            <div
                data-skyline
                className="absolute inset-x-0 h-[calc(var(--u)*22)] [--u:3px] sm:[--u:4px] lg:[--u:5px]"
                style={{ bottom: `calc(var(--sky-lift, 0px) * ${ROWS[row].lift})`, "--rise": SKYLINE_RISE[row] } as React.CSSProperties}
            >
                <svg
                    viewBox={`0 0 ${TOWN_COLS} ${TOWN_ROWS}`}
                    shapeRendering="crispEdges"
                    className="absolute top-0 left-[calc(50%_-_var(--u)*240)] w-[calc(var(--u)*480)] h-[calc(var(--u)*160)] max-w-none"
                    aria-hidden="true"
                >
                    <path d={walls} style={{ fill: `var(--sky-town-${row})` }} />
                    {windows && (
                        <>
                            <defs>
                                <pattern id={`${id}p`} x={PAD} y={GRID_Y} width={CELL_W} height={CELL_H} patternUnits="userSpaceOnUse">
                                    <rect width={PANE} height={PANE} style={{ fill: "var(--sky-pane)" }} />
                                </pattern>
                                <pattern id={`${id}l`} x={PAD} y={GRID_Y} width={CELL_W * 4} height={CELL_H * 4} patternUnits="userSpaceOnUse">
                                    {lowerLit.map(([c, r]) => (
                                        <rect key={`${c}-${r}`} x={c * CELL_W} y={r * CELL_H} width={PANE} height={PANE} fill="#FFE08A" />
                                    ))}
                                </pattern>
                            </defs>
                            <path d={windows} fill={`url(#${id}p)`} />
                            <path
                                d={lower}
                                fill={`url(#${id}l)`}
                                className="transition-opacity duration-1000"
                                style={{ opacity: "var(--lights-on, 0)" }}
                            />
                            {/* On load they also switch on in step order (town-light, globals.css) */}
                            {steps.map((d, i) => {
                                const on = (i + 0.5) / LIGHT_STEPS;
                                return (
                                    <path
                                        key={i}
                                        d={d}
                                        fill="#FFE08A"
                                        className="town-light transition-opacity duration-1000"
                                        style={{
                                            opacity: `clamp(0, (var(--lights-on, 0) - ${on.toFixed(3)}) * 25, 1)`,
                                            animationDelay: `${(0.6 + on * 4).toFixed(2)}s`,
                                        }}
                                    />
                                );
                            })}
                        </>
                    )}
                </svg>
            </div>
        </div>
    );
}

/**
 * Everything seen through the glass, for the visitor's time of day, each part
 * shifting on its own with where you look from as the page scrolls (see depth()).
 * The root is a size container, so depths are in cqh/cqw of this window.
 */
export function WindowSky({
    entrance = true,
    lift,
}: {
    /** Play the load-in entrance and hold still until the page scrolls (hero only). */
    entrance?: boolean;
    /** How far to raise the skyline off the bottom of the glass (a CSS length), e.g. clear of the laptop. */
    lift?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    useWindowLook(ref, entrance);
    return (
        <div
            ref={ref}
            aria-hidden="true"
            className={`absolute inset-0 overflow-hidden [container-type:size] ${entrance ? "animate-hero-sky" : ""}`}
            style={lift ? ({ "--sky-lift": lift } as React.CSSProperties) : undefined}
        >
            {/* The backdrop: the sky itself, with the stars. It barely moves (under 1%). */}
            <div className="absolute inset-0 will-change-[translate]" {...depth(0.8)}>
                {/* Sky gradients, crossfaded when the phase changes. Each is padded above
                    and below with its end colours, so a shifted view never runs out of sky. */}
                {SKY_PHASES.map((p) => (
                    <div
                        key={p}
                        className={`absolute inset-x-0 -top-[20%] -bottom-[20%] opacity-0 transition-opacity duration-1000 ease-out ${SHOW_IN[p]}`}
                        style={{
                            background: `${THEMES[p].gradient} center/100% calc(100% / 1.4) no-repeat,linear-gradient(${THEMES[p].top},${THEMES[p].top}) top/100% 50% no-repeat,linear-gradient(${THEMES[p].horizon},${THEMES[p].horizon}) bottom/100% 50% no-repeat`,
                        }}
                    />
                ))}

                <Stars />
                {/* Now and then a shooting star, at night */}
                <div className={`${fade} ${show("night")}`}>
                    <ShootingStar className="top-[10%] left-[76%]" cycle={27} delay={-17} />
                    <ShootingStar className="hidden sm:block top-[22%] left-[34%]" cycle={43} delay={-8} />
                </div>
            </div>

            <SunAndMoon />

            {/* Far: small clouds, the plane and the birds */}
            <div className="absolute top-[14%] left-[8%] animate-cloud-drift-slow [animation-delay:-60s] will-change-[translate]" {...depth(9, "late", 2.5)}>
                <PixelArt rows={CLOUD_SMALL} palette={CLOUD_PALETTE} className="w-[96px] h-auto opacity-90" />
            </div>
            <div className="absolute top-[46%] left-[62%] animate-cloud-drift-slow [animation-delay:-150s] will-change-[translate]" {...depth(8.5, "lag", -1.5)}>
                <PixelArt rows={CLOUD_SMALL} palette={CLOUD_PALETTE} className="w-[80px] h-auto opacity-80" />
            </div>
            {/* Now and then a plane crosses, high up (not at night) */}
            <div className="sky-plane absolute top-[9%] left-0 in-data-[sky=night]:hidden will-change-[translate]" {...depth(9)}>
                <div className="relative">
                    <span className="absolute right-full top-[45%] mr-[2px] h-[2px] w-[90px] bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.75))]" />
                    <PixelArt rows={PLANE} palette={{ B: "#7E98B8", W: "#DCE8F5" }} className="w-[30px] h-auto" />
                </div>
            </div>
            {/* Birds: morning to dusk, none at night */}
            <div className="absolute top-[22%] left-[30%] animate-bird-flight in-data-[sky=night]:hidden will-change-[translate]" {...depth(8, "early", 3)}>
                <div className="flex gap-3 items-start">
                    <Bird className="w-[15px]" />
                    <Bird className="w-[12px] mt-2 [animation-delay:-180ms]" />
                </div>
            </div>

            {/* Nearer: the big clouds (still behind the hills and town, so they shift more than those) */}
            <div className="absolute top-[6%] left-[20%] animate-cloud-drift [animation-delay:-20s] will-change-[translate]" {...depth(7.5, "lag", -2)}>
                <PixelArt rows={CLOUD_LARGE} palette={CLOUD_PALETTE} className="w-[168px] lg:w-[196px] h-auto" />
            </div>
            <div className="absolute top-[58%] left-[74%] animate-cloud-drift [animation-delay:-75s] will-change-[translate]" {...depth(7, "late", 1.5)}>
                <PixelArt rows={CLOUD_LARGE} palette={CLOUD_PALETTE} className="w-[140px] lg:w-[168px] h-auto" />
            </div>

            <SkylineLayer row="back" />
            <SkylineLayer row="mid" />
            <SkylineLayer row="front" />

            {/* Soft shade under the head of the frame */}
            <div className="absolute inset-0 shadow-[inset_0_14px_28px_-16px_rgb(16_60_100/0.35)]" />
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* The window: a walnut French casement, opened out                    */
/* ------------------------------------------------------------------ */

/** Walnut frame colours (tokens in globals.css, shared with the sill). */
export const FRAME = {
    face: "var(--color-window-frame)",
    shade: "var(--color-window-frame-shade)",
    edge: "var(--color-window-frame-edge)",
} as const;

/**
 * Soft paw prints left on the glass of the open panels (from lg up). They sit in
 * the panel's own plane, so they swing with it. Decoration: they only fade in,
 * once the window has settled.
 */
const PANEL_PRINTS = [
    { x: 30, y: 46, rot: -14, big: true, delay: 1.7 },
    { x: 58, y: 54, rot: 12, big: true, delay: 1.85 },
    { x: 36, y: 63, rot: -6, big: false, delay: 2.0 },
] as const;

// Bevels: a lit edge and a dark edge on every wooden piece, so nothing reads flat.
// (Written out in full: Tailwind only generates classes it can read literally.)
const STILE = "absolute wood-v shadow-[inset_1px_0_0_rgb(255_232_205/0.22),inset_-1px_0_0_rgb(30_14_4/0.5)]";
const RAIL = "absolute wood-h shadow-[inset_0_1px_0_rgb(255_232_205/0.22),inset_0_-1px_0_rgb(30_14_4/0.5)]";

/**
 * One casement panel, hinged on the jamb and swung outward (away from the
 * visitor), so it recedes behind the frame. Real 3D: perspective and width step
 * up with the screen so the panel always reads as half the window, opened about
 * 60 degrees. Built like a real sash: two stiles, a top rail, a deeper bottom
 * rail, and glazing bars (2 x 3 panes) over clear, faintly tinted glass.
 */
function CasementPanel({ side, alwaysOpen }: { side: "left" | "right"; alwaysOpen?: boolean }) {
    const left = side === "left";
    // Phones: panels nearly closed (the hero's copy sits above the window there),
    // unless the copy sits on the glass at every size.
    const phone = alwaysOpen ? "w-[clamp(72px,20vw,290px)] [--a:60deg]" : "w-[calc(50%_-_clamp(9px,1.45vw,20px))] [--a:14deg]";
    return (
        <div
            // Hung inside the opening (under the head, above the bottom rail), so no corner of the sash hides behind the frame
            className={`absolute top-[clamp(9px,1.45vw,20px)] bottom-1.5 sm:bottom-2 lg:bottom-2.5 xl:bottom-3 ${left ? "left-[clamp(9px,1.45vw,20px)] origin-left" : "right-[clamp(9px,1.45vw,20px)] origin-right"} ${phone} sm:w-[clamp(72px,20vw,290px)] [--p:clamp(480px,90vw,1300px)] sm:[--a:60deg] lg:[--a:58deg] shadow-[0_0_0_1px_var(--color-window-frame-edge)]`}
            style={{ transform: `perspective(var(--p)) rotateY(calc(var(--a) * ${left ? 1 : -1}))` }}
        >
            {/* Glass: a cool tint, one broad glint and one thin one. The glints slide
                across the pane with the sun or moon (--body-t) and are brightest on
                the panel on its side of the sky. */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(205_232_255/0.16),rgb(255_255_255/0.05))]" />
            <div
                className="absolute inset-0 bg-[linear-gradient(125deg,rgb(255_255_255/0.26)_0%,rgb(255_255_255/0.07)_15%,transparent_16%,transparent_29%,rgb(255_255_255/0.14)_30%,transparent_33%)] bg-size-[200%_100%] transition-[opacity,background-position] duration-1000"
                style={{
                    backgroundPositionX: "calc(100% - var(--body-t, 0.5) * 100%)",
                    opacity: `calc(0.45 + 0.55 * ${left ? "var(--body-t, 0.5)" : "(1 - var(--body-t, 0.5))"})`,
                }}
            />

            {/* Paw prints on the glass */}
            <div aria-hidden="true" className="hidden lg:block absolute inset-0">
                {PANEL_PRINTS.map((p, i) => (
                    <span
                        key={i}
                        className="absolute animate-paw-fade"
                        style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `rotate(${p.rot}deg)`, animationDelay: `${p.delay}s` }}
                    >
                        <PixelArt
                            rows={PAW}
                            palette={{ p: "rgb(255 255 255 / 0.6)" }}
                            smooth
                            className={`${p.big ? "w-[24px] xl:w-[28px]" : "w-[18px] xl:w-[22px]"} h-auto`}
                        />
                    </span>
                ))}
            </div>

            {/* Glazing bars: one upright, two across */}
            <div className={`${STILE} inset-y-0 left-1/2 -translate-x-1/2 w-[2px] sm:w-[3px] lg:w-1 xl:w-[5px]`} />
            <div className={`${RAIL} inset-x-0 top-1/3 -translate-y-1/2 h-[2px] sm:h-[3px] lg:h-1 xl:h-[5px]`} />
            <div className={`${RAIL} inset-x-0 top-2/3 -translate-y-1/2 h-[2px] sm:h-[3px] lg:h-1 xl:h-[5px]`} />

            {/* Sash: stiles, top rail, deeper bottom rail */}
            <div className={`${STILE} inset-y-0 left-0 w-1 sm:w-1.5 lg:w-2 xl:w-2.5`} />
            <div className={`${STILE} inset-y-0 right-0 w-1 sm:w-1.5 lg:w-2 xl:w-2.5`} />
            <div className={`${RAIL} inset-x-0 top-0 h-1 sm:h-1.5 lg:h-2 xl:h-2.5`} />
            <div className={`${RAIL} inset-x-0 bottom-0 h-1.5 sm:h-2 lg:h-3 xl:h-3.5`} />

            {/* Copper handle on its backplate, on the free edge */}
            <div
                className={`absolute top-[50%] ${left ? "right-0" : "left-0"} w-1 sm:w-1.5 lg:w-2 xl:w-2.5 h-5 sm:h-7 lg:h-10 xl:h-12 rounded-[2px] bg-[#3B2A20]`}
            >
                <div
                    className={`absolute top-1/2 -translate-y-1/2 ${left ? "-right-[2px] sm:-right-[3px] lg:-right-1" : "-left-[2px] sm:-left-[3px] lg:-left-1"} w-[3px] sm:w-1 lg:w-1.5 xl:w-2 h-3/4 rounded-full bg-[linear-gradient(90deg,#F0B184,#C27245_55%,#8E4C2A)] shadow-[0_1px_2px_rgb(40_20_10/0.5)]`}
                />
            </div>
        </div>
    );
}

/** An iron butt hinge on the jamb's inner edge. */
function Hinge({ side, at }: { side: "left" | "right"; at: "top" | "bottom" }) {
    return (
        <div
            className={`absolute ${at === "top" ? "top-[13%]" : "bottom-[13%]"} ${
                side === "left" ? "left-[calc(clamp(9px,1.45vw,20px)_-_4px)]" : "right-[calc(clamp(9px,1.45vw,20px)_-_4px)]"
            } w-[5px] sm:w-1.5 lg:w-2 xl:w-2.5 h-4 sm:h-6 lg:h-8 xl:h-9 rounded-[2px] bg-[linear-gradient(90deg,#2B2623,#5C544E_45%,#2B2623)] shadow-[0_1px_2px_rgb(0_0_0/0.45)]`}
        >
            {/* Knuckle joints */}
            <span className="absolute inset-x-0 top-1/3 h-px bg-black/50" />
            <span className="absolute inset-x-0 top-2/3 h-px bg-black/50" />
        </div>
    );
}

/**
 * The window, at every screen size: a walnut frame around the whole sky (head
 * under the header, jambs at the edges, a bottom rail on the sill) with its two
 * casement panels opened out on iron hinges. The middle is open air, so nothing
 * crosses the copy. The sill is drawn by each scene, since what sits on it differs.
 */
export function WindowFrame({ alwaysOpen = false }: { alwaysOpen?: boolean } = {}) {
    const jamb = "absolute inset-y-0 w-[clamp(9px,1.45vw,20px)] wood-v";
    return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            {/* Panels hang outside, behind the frame */}
            <CasementPanel side="left" alwaysOpen={alwaysOpen} />
            <CasementPanel side="right" alwaysOpen={alwaysOpen} />

            {/* Depth: light comes from above, so the head shades the top of the opening, the jambs a little, the bottom not at all */}
            <div className="absolute inset-0 shadow-[inset_0_22px_28px_-20px_rgb(40_20_10/0.3),inset_14px_0_22px_-18px_rgb(40_20_10/0.2),inset_-14px_0_22px_-18px_rgb(40_20_10/0.2)]" />

            {/* Frame: casing with an inner stop moulding (the two-step edge facing the opening) */}
            <div
                className={`${jamb} left-0 shadow-[inset_1px_0_0_rgb(255_232_205/0.2),inset_-3px_0_0_var(--color-window-frame-shade),inset_-4px_0_0_var(--color-window-frame-edge),5px_0_9px_-4px_rgb(40_20_10/0.5)]`}
            />
            <div
                className={`${jamb} right-0 shadow-[inset_-1px_0_0_rgb(255_232_205/0.2),inset_3px_0_0_var(--color-window-frame-shade),inset_4px_0_0_var(--color-window-frame-edge),-5px_0_9px_-4px_rgb(40_20_10/0.5)]`}
            />
            <div className="absolute inset-x-0 top-0 h-[clamp(9px,1.45vw,20px)] wood-h shadow-[inset_0_-3px_0_var(--color-window-frame-shade),inset_0_-4px_0_var(--color-window-frame-edge),0_5px_9px_-4px_rgb(40_20_10/0.5)]" />
            <div className="absolute inset-x-0 bottom-0 h-1.5 sm:h-2 lg:h-2.5 xl:h-3 wood-h shadow-[inset_0_1px_0_rgb(255_232_205/0.28),inset_0_-1px_0_rgb(30_14_4/0.4)]" />

            <Hinge side="left" at="top" />
            <Hinge side="left" at="bottom" />
            <Hinge side="right" at="top" />
            <Hinge side="right" at="bottom" />
        </div>
    );
}


/** A streak that flashes across the night sky once every `cycle` seconds. */
function ShootingStar({ className, cycle, delay }: { className: string; cycle: number; delay: number }) {
    return (
        <span className={`absolute rotate-[150deg] ${className}`}>
            <span
                className="sky-shooting-star block h-[2px] w-[64px] bg-[linear-gradient(90deg,transparent,rgb(255_251_234/0.9))]"
                style={{ animationDuration: `${cycle}s`, animationDelay: `${delay}s` }}
            />
        </span>
    );
}

function Bird({ className = "" }: { className?: string }) {
    const palette = { B: "#5B7FA3" };
    return (
        <span className={`relative block aspect-[5/3] ${className}`}>
            <PixelArt rows={BIRD_UP} palette={palette} className="absolute inset-0 w-full h-full animate-wing-up" />
            <PixelArt rows={BIRD_DOWN} palette={palette} className="absolute inset-0 w-full h-full animate-wing-down" />
        </span>
    );
}

/* ------------------------------------------------------------------ */
/* Sill                                                                */
/* ------------------------------------------------------------------ */

/**
 * The window sill: a deep walnut board, a little wider than the window, seen
 * slightly from above (its top, lit by the window, then its rounded front edge),
 * casting a shadow on the wall. `children` sit on it, positioned against the
 * board: the plant in the hero (no cats there, decided Dec 1), the plant and the
 * three cats in the download banner.
 */
export function WindowSill({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
    return (
        <div className={`relative w-[calc(100%_+_2*var(--so))] ${className}`}>
            <div className="relative h-3.5 sm:h-[18px] lg:h-6 xl:h-7 wood-h [--wood:#94634A] [--si:calc(var(--so)*0.85)] [clip-path:polygon(var(--si)_0,calc(100%_-_var(--si))_0,100%_100%,0_100%)] shadow-[inset_0_1px_0_rgb(40_20_10/0.25),inset_0_4px_6px_-3px_rgb(40_20_10/0.28)]">
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_10%,rgb(255_236_210/0.2))]" />
            </div>
            <div className="h-2 sm:h-2.5 lg:h-3 xl:h-3.5 rounded-b-[4px] wood-h [--wood:#6A422C] shadow-[inset_0_1px_0_rgb(255_226_196/0.4),inset_0_-1px_0_rgb(30_14_4/0.55),0_1px_2px_rgb(40_20_10/0.3)]" />
            <div aria-hidden="true" className="absolute left-[3%] right-[3%] top-[calc(100%_-_4px)] h-3 sm:h-4 lg:h-5 -z-10 rounded-[50%] bg-[rgb(40_20_10/0.22)] blur-[6px] sm:blur-[8px] pointer-events-none" />
            {children && <div className="absolute inset-0">{children}</div>}
        </div>
    );
}

/** Soft contact shadow under a cat sitting on the sill (download banner only). */
export function SillShadow() {
    return (
        <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 bottom-[3px] sm:bottom-1 lg:bottom-1.5 w-3/4 h-2 sm:h-2.5 lg:h-3 rounded-[50%] bg-[rgb(40_20_10/0.3)] blur-[2px]" />
    );
}

/* ------------------------------------------------------------------ */
/* Sill props                                                          */
/* ------------------------------------------------------------------ */

const PLANT = [
    ".......g......",
    "......gG..g...",
    "..g...gG.gG...",
    "..Gg..GgGG....",
    "...GGgGG..gg..",
    ".gg.GGG..gGG..",
    "..GGgGG.GGg...",
    "....GGGGG.....",
    "...PPPPPPPP...",
    "...pPPPPPPp...",
    "....pPPPPp....",
    "....pPPPPp....",
    ".....pppp.....",
] as const;

export function SillPlant({ className }: { className?: string }) {
    return (
        <PixelArt
            rows={PLANT}
            palette={{ G: "#5DB37E", g: "#86D19E", P: "#F2A37E", p: "#D9835F" }}
            className={className}
        />
    );
}

/* ------------------------------------------------------------------ */
/* Laptop                                                              */
/* ------------------------------------------------------------------ */

/**
 * The visitor's own laptop, seen from the chair: the lid faces us and its screen
 * holds the app preview. Drawn smooth on purpose (it's the real-world object),
 * in the window's art style:
 * - warm materials: champagne brushed aluminium (`metal-h`) and a warm charcoal
 *   bezel, so it sits in the room's light instead of reading as cold grey;
 * - crisp stacked edge bands like the frame and sill (a shade band, then a darker
 *   edge line) rather than soft gradients;
 * - a warm cream highlight on every top edge and warm brown shadows beneath;
 * - the window it faces, faintly reflected in the screen glass.
 *
 * Top to bottom: the aluminium shell rim around the bezel (lens, thicker chin),
 * the hinge, then the keyboard deck lying flat in the desk's perspective, with
 * its keyboard, trackpad and front edge. The deck sits outside the layout flow,
 * so the laptop's box is the lid and hinge only.
 */
export function Laptop({ children }: { children: React.ReactNode }) {
    return (
        <div className="relative w-full">
            {/* Lid: the aluminium shell shows as a bright rim, with a crisp outer edge line */}
            <div className="metal-h [--metal:#CFC7BC] relative rounded-t-[24px] sm:rounded-t-[31px] p-[2px] sm:p-[3px] shadow-[inset_0_1px_0_rgb(255_250_242/0.95),inset_0_0_0_1px_rgb(70_54_40/0.35),0_30px_60px_-30px_rgb(40_20_10/0.45),0_3px_8px_-2px_rgb(40_20_10/0.2)]">
                {/* Bezel: warm charcoal glass, lit along the top, with a shaded chin band */}
                <div className="relative rounded-t-[22px] sm:rounded-t-[28px] bg-[linear-gradient(180deg,#36302C_0%,#26211E_38%,#1C1816_100%)] p-2.5 sm:p-3.5 pb-[clamp(10px,2.6%,26px)] shadow-[inset_0_1px_0_rgb(255_236_214/0.18),inset_0_0_0_1px_rgb(20_14_10/0.6),inset_0_-3px_0_#14110F]">
                    {/* Camera: a lens with a warm glint */}
                    <span
                        aria-hidden="true"
                        className="absolute top-[5px] sm:top-[7px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#6B6A78_0%,#1A1716_55%,#0B0908_100%)] ring-1 ring-[rgb(255_236_214/0.08)]"
                    />
                    {/* Screen: a crisp dark edge where the panel meets the bezel */}
                    <div className="relative overflow-hidden rounded-t-[12px] sm:rounded-t-[16px] rounded-b-[3px] bg-white aspect-[16/10] shadow-[0_0_0_1px_#0E0B0A]">
                        {children}
                        {/* Screen glass: a faint reflection of the window it faces (two pane
                            panels, warm daylight), a diagonal sheen, and a glow along the top */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[linear-gradient(104deg,transparent_0_6%,rgb(255_246_232/0.09)_6%_15%,transparent_15%_17%,rgb(255_246_232/0.07)_17%_25%,transparent_25%),linear-gradient(115deg,rgb(255_255_255/0.14)_0%,transparent_34%),linear-gradient(180deg,rgb(255_244_228/0.1),transparent_10%)]"
                        />
                        {/* Inner shadow cast by the bezel lip onto the glass */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_2px_3px_rgb(20_14_10/0.25)]" />
                    </div>
                    {/* Glossy edge along the chin */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-[6%] bottom-[3px] h-px bg-[linear-gradient(90deg,transparent,rgb(255_236_214/0.14),transparent)]"
                    />
                </div>
            </div>
            <div aria-hidden="true" className="relative">
                {/* Hinge: warm dark band in the lid's shadow, crisp edge underneath */}
                <div className="relative mx-[2%] h-[clamp(3px,0.5%,5px)] bg-[linear-gradient(180deg,#2E2724,#130F0D)] shadow-[inset_0_-1px_0_#0A0807]" />
                {/*
                  Keyboard deck: lies in the desk's plane at the desk's camera angle (--pitch)
                  and recedes toward the desk's vanishing point (--vp, below the hinge). It
                  hangs off the hinge toward the viewer, outside the layout flow, so its
                  camera sits twice as far back (--cam × 2) to give the gentle flare it
                  would have resting deeper in the scene. --deck-pitch lets the landing
                  hold the front edge up a little in the air.
                */}
                <div data-deck-camera className="absolute inset-x-0 top-full h-0 [perspective:calc(var(--cam,2000px)*var(--deck-far,2))] [perspective-origin:50%_var(--vp,0px)]">
                    <div data-laptop-deck className="bg-[#E2DBD0] relative w-full aspect-[var(--deck-aspect,1/0.6)] origin-top [transform:rotateX(var(--deck-pitch,var(--pitch,68deg)))] [transform-style:preserve-3d] rounded-t-[3px] rounded-b-[clamp(10px,2.4%,26px)] shadow-[inset_0_5px_6px_-2px_rgb(40_28_18/0.45),inset_0_0_0_1px_rgb(70_54_40/0.25),inset_0_-2px_0_rgb(255_252_246/0.7)]">
                        {/* Keyboard and trackpad, as on the app-introduction pubmat */}
                        <DeckKeys />
                        <div className="bg-[#D8D0C4] absolute left-[31%] w-[38%] top-[68%] h-[26%] rounded-[3.3%/10%] shadow-[inset_0_0_0_1px_rgb(70_54_40/0.3),inset_0_1px_0_rgb(255_252_246/0.8),0_1px_0_rgb(255_252_246/0.5)]" />
                        {/* Front edge face: cream top line, shade band and darker edge, like the sill */}
                        <div className="bg-[#E4DDD3] absolute inset-x-0 top-full h-[clamp(12px,2.8%,28px)] origin-top [transform:rotateX(-90deg)] rounded-b-[clamp(10px,2.4%,26px)] shadow-[inset_0_1px_0_rgb(255_252_246/0.95),inset_0_-2px_0_#B4AA9D,inset_0_-3px_0_#8F8578]">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
