"use client";

/* eslint-disable @next/next/no-img-element -- pixel art strips, scaled with sharp pixels */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TimerCat } from "@/components/app-ui/timer-window";
import { reached, useShowTime } from "./laptop-show";
import { BREAK_FRAME_MS, START_OFFSET_MS, appLoop, breakSequence, stripKeyframes, type CatState } from "./cat-loops";

/**
 * Void, Ginger and Tux flung out of Pawse's dock icon when it's clicked
 * (laptop-show's open beat), and back into it when they leave.
 *
 * Intro, the launch fling: the click sets off the icon's launch bounce, three
 * hops, and each hop flings a cat out at its peak (Void, then Ginger, then Tux).
 * Each leaves the icon tiny, arcs out through the screen's glass, growing as it
 * comes toward you, flipping as it goes (the cat-flip frames, one per sixth of the
 * flight, played backwards on the way home), and lands on its spot with a squash.
 *
 * Outro, the same in reverse (the laptop lifts off the desk, or Replay): Tux,
 * then Ginger, then Void hop back along their arcs, shrinking into the icon,
 * which dips to catch each one. On landing again they're flung out again.
 *
 * Their spots: all three on the keyboard deck at every screen size (Ginger at its
 * left end, Tux on the trackpad, Void on the right of the palm rest), so none is
 * ever cut off by the screen's edge and all scale with the laptop. There they stand
 * IN the deck's own 3D plane, as upright cards (billboards) with no shadow
 * (removed by request, Dec 2026), so as the camera pitches, the scene zooms
 * and the mat sinks while scrolling, they stay on their spot with the right
 * perspective, size and depth. All three are the same size (CAT_W).
 *
 * Each cat has two copies, rendered into place with portals: on its spot (the
 * deck, [data-laptop-deck], or the mat, [data-desk-mat]) and in the air (in the
 * hero's stage, [data-hero-stage], above the laptop's and desk's layers). The
 * flight is measured every frame from the live positions of the dock icon
 * ([data-lp-dock-icon], in laptop-desktop) and the spot, relative to the stage,
 * so the browser scrolls a flying cat along with the laptop: however fast the
 * page is dragged, it can't be left behind over another section. The icon's hops and catches play on its wrapper
 * ([data-lp-dock-hop]), from here, so they always match the cats.
 *
 * With reduced motion they simply sit on their spots. Their moves are the app's (cat-loops.ts): through the
 * session Ginger sleeps, Void reads and Tux sips, each resting 2.5s then running its strip three times; once
 * it's done they sit in their idle loop. As the break starts each plays its break strip once (the app's
 * petting: Tux grooms, Void gets petted; Ginger has none, she just keeps idling), a heart over its head, then
 * settles into idle. All the strips are
 * kept mounted and only shown or hidden, so the switches never reload an image.
 *
 * Decorative: the laptop screen's label describes the scene.
 */

/**
 * A strip of 64px frames filling its box, played the way the app plays its cats (cat-loops.ts): rests on its still
 * for 2.5s, runs three times through, repeats. Held on its first frame when not playing. It restarts from the rest
 * each time it is shown, so a cat coming back into view always starts calm.
 */
function LoopStrip({ cat, state, frames, play = true }: { cat: TimerCat; state: CatState; frames: number; play?: boolean }) {
    const name = `lp-${cat}-${state}`;
    const anim = stripKeyframes(name, frames, appLoop(cat, state, frames));
    return (
        <span className="absolute inset-0 overflow-hidden">
            <style>{anim.css}</style>
            <img
                src={`/sprites/${cat}-body-${state}-sheet.png`}
                alt=""
                draggable={false}
                className="absolute left-0 top-0 h-full max-w-none [image-rendering:pixelated]"
                style={{
                    width: `${frames * 100}%`,
                    animation: play ? `${name} ${anim.durationMs}ms step-end -${START_OFFSET_MS[cat]}ms infinite` : undefined,
                }}
            />
        </span>
    );
}

/** The break strip (Tux grooms, Ginger does zoomies, Void gets petted), once, 0.1s a frame, as the app's petting plays it. */
function BreakStrip({ cat, frames, play }: { cat: TimerCat; frames: number; play: boolean }) {
    const name = `lp-${cat}-break`;
    const anim = stripKeyframes(name, frames, breakSequence(frames));
    return (
        <span className="absolute inset-0 overflow-hidden">
            <style>{anim.css}</style>
            <img
                src={`/sprites/${cat}-body-break-sheet.png`}
                alt=""
                draggable={false}
                className="absolute left-0 top-0 h-full max-w-none [image-rendering:pixelated]"
                style={{
                    width: `${frames * 100}%`,
                    animation: play ? `${name} ${anim.durationMs}ms step-end 1 forwards` : undefined,
                }}
            />
        </span>
    );
}

/** The flip strip's frames (public/sprites/*-flip-sheet.png, built from cat-flip/): crouch, leap, tumble, belly-up. */
const FLIP_FRAMES = 6;

/** Shows frame `k` of a cat's flip strip on its flying copy (no timers: the flight's progress picks it). */
function setFlip(el: HTMLElement, k: number) {
    const img = el.querySelector<HTMLElement>("[data-flip]");
    if (img) img.style.transform = `translateX(${(-k * 100) / FLIP_FRAMES}%)`;
}

/** How many times the three tumble frames go round during a flight: each trip through them is one spin. */
const SPINS = 2;

/**
 * Which flip frame at `u` of the flight: a short crouch and leap, then the three tumble
 * frames, round SPINS times, over half the flight, then the belly-up landing pose held to the end.
 */
function flipFrame(u: number) {
    if (u < 0.08) return 0;
    if (u < 0.22) return 1;
    if (u < 0.8) return 2 + (Math.min(3 * SPINS - 1, Math.floor(((u - 0.22) / 0.58) * 3 * SPINS)) % 3);
    return 5;
}

/** A pixel heart with a one-pixel dark outline (9 x 8 cells). */
const HEART = ["..KK.KK..", ".KHHKHHK.", "KHHHHHHHK", "KHHHHHHHK", ".KHHHHHK.", "..KHHHK..", "...KHK...", "....K...."];

/** Break time: a heart pops over a cat's head as it hops. */
function Heart({ delay }: { delay: number }) {
    return (
        <span className="lp-heart absolute left-[34.5%] bottom-[99%] w-[31%]" style={{ animationDelay: `${delay}ms` }}>
            <svg viewBox="0 0 9 8" shapeRendering="crispEdges" className="block w-full h-auto">
                {HEART.flatMap((row, y) => [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={c === "K" ? "#1A1A1A" : "#E5283F"} />)))}
            </svg>
        </span>
    );
}

type Spot = {
    /** Which surface: the keyboard deck (tilted by --deck-pitch) or the felt mat (--pitch). */
    on: "deck" | "mat";
    /** The spot: % across the surface, and % from its back edge to its front. */
    x: number;
    y: number;
    /** The cat's width, in laptop widths (--lw). */
    w: number;
    /** Tailwind display classes: which screen sizes use this spot. */
    show: string;
};

type Cat = {
    cat: TimerCat;
    /** Strip frame counts: focus (null: idles through the session too), idle and break (the app's cats, cat-loops.ts). */
    focus: number | null;
    /** How much bigger her focus strip is drawn (Ginger's curled-up sleeping pose is small in its frame). */
    focusScale?: number;
    idle: number;
    /** null: no break strip (Ginger's zoomies are left out; she just goes on idling). */
    break: number | null;
    /** When its break animation starts, ms after the done beat. */
    hop: number;
    spots: Spot[];
};

/** Every cat's width, in laptop widths: the same for all three, so they scale together with the laptop at every size. */
const CAT_W = 0.19;

/** In fling order (the outro runs it backwards). */
const CATS: Cat[] = [
    {
        cat: "void",
        hop: 460,
        focus: 5,
        idle: 5,
        break: 7,
        spots: [{ on: "deck", x: 81, y: 80, w: CAT_W, show: "block" }],
    },
    {
        cat: "ginger",
        hop: 220,
        focus: 4,
        focusScale: 1.2,
        idle: 5,
        break: null,
        spots: [{ on: "deck", x: 19, y: 80, w: CAT_W, show: "block" }],
    },
    {
        cat: "tux",
        hop: 340,
        focus: 6,
        idle: 5,
        break: 10,
        spots: [{ on: "deck", x: 50, y: 80, w: CAT_W, show: "block" }],
    },
];

/**
 * The icon's launch bounce (.lp-fling in globals.css, 1.3s) peaks at 20%, 50% and
 * 78%: a cat leaves at each peak (ms after the click).
 */
const FLING_AT = [260, 650, 1010];
const FLY_MS = 1100;
/** The outro: a cat leaves every HOME_GAP ms, each taking HOME_MS to reach the icon. */
const HOME_GAP = 220;
const HOME_MS = 600;

const clamp01 = (u: number) => Math.min(Math.max(u, 0), 1);
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeIn = (u: number) => u * u;
const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/** A box on screen: its bottom centre and width (the cats are square). */
type Box = { x: number; y: number; w: number };
const boxOf = (el: Element | null | undefined): Box | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 ? { x: r.left + r.width / 2, y: r.bottom, w: r.width } : null;
};
/** Where a cat leaves from (and goes back to): tiny, its feet in the icon's middle. */
const iconBox = (el: Element | null | undefined): Box | null => {
    const b = boxOf(el);
    return b && { x: b.x, y: b.y - b.w * 0.35, w: b.w * 0.7 };
};

/**
 * Places the flying copy between two boxes, `u` of the way, arcing `arc` px up, sized `size` of the way.
 * The boxes are on-screen; the copy is positioned inside `stage`, so they are taken relative to it.
 */
function place(el: HTMLElement, stage: Element, from: Box, to: Box, u: number, size: number, arc: number) {
    const w = (from.w + (to.w - from.w) * size) * (1 + AIR_BOOST * Math.sin(Math.PI * u));
    const x = from.x + (to.x - from.x) * easeInOut(u);
    const y = from.y + (to.y - from.y) * u - arc;
    const o = stage.getBoundingClientRect();
    el.style.width = `${w.toFixed(1)}px`;
    el.style.transform = `translate3d(${(x - o.left - w / 2).toFixed(1)}px, ${(y - o.top - w).toFixed(1)}px, 0)`;
}

/** The launch fling's arc: its height in laptop widths, a little lower on the way down. */
const FLING_ARC = 180 / 760;
/** In the air a cat is drawn up to this much bigger (peaking mid-flight), back to its size on landing. */
const AIR_BOOST = 0.3;

/** Restarts a one-off CSS animation on an element. */
function replay(el: HTMLElement | null | undefined, cls: string) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
}

/**
 * One cat's body: its focus strip through the session (Ginger sleeps, Void reads, Tux sips), its idle strip once the
 * session is done, and, as the break starts, its break strip once (the app's petting) before it settles into idle.
 * All three are kept mounted and only shown or hidden, so the switches never reload an image.
 */
function CatBody({ c, done, play, settled }: { c: Cat; done: boolean; play: boolean; settled: boolean }) {
    const [petting, setPetting] = useState(false);
    useEffect(() => {
        if (!done || settled || c.break === null) return;
        const start = setTimeout(() => setPetting(true), c.hop);
        const end = setTimeout(() => setPetting(false), c.hop + c.break * BREAK_FRAME_MS);
        return () => {
            clearTimeout(start);
            clearTimeout(end);
            setPetting(false);
        };
    }, [done, settled, c.hop, c.break]);

    const focusing = !done && c.focus !== null;
    const resting = !petting;
    return (
        <>
            {c.focus !== null && (
                <span
                    className={focusing && resting ? "absolute inset-0 origin-bottom" : "hidden"}
                    style={c.focusScale ? { transform: `scale(${c.focusScale})` } : undefined}
                >
                    <LoopStrip cat={c.cat} state="focus" frames={c.focus} play={play && focusing} />
                </span>
            )}
            <span className={!focusing && resting ? "contents" : "hidden"}>
                <LoopStrip cat={c.cat} state="idle" frames={c.idle} play={play && !focusing} />
            </span>
            {c.break !== null && (
                <span className={petting ? "contents" : "hidden"}>
                    <BreakStrip cat={c.cat} frames={c.break} play={petting} />
                </span>
            )}
        </>
    );
}

export default function LaptopPopouts() {
    const { beat, show } = useShowTime();
    const settled = show.settled;
    const done = reached(beat, "done");
    const play = !settled && !show.userPaused;
    // Out once Pawse is clicked, while the laptop is on the desk.
    const wantOut = reached(beat, "open") && show.landed && !settled;

    // The places in the hero the cats are rendered into, and the dock icon they come out of.
    const rootRef = useRef<HTMLDivElement>(null);
    const [targets, setTargets] = useState<{ stage: Element; deck: Element; mat: Element; icon: HTMLElement; hop: HTMLElement } | null>(null);
    useLayoutEffect(() => {
        const hero = rootRef.current?.closest("section") ?? document;
        const stage = hero.querySelector("[data-hero-stage]");
        const deck = hero.querySelector("[data-laptop-deck]");
        const mat = hero.querySelector("[data-desk-mat]");
        const icon = hero.querySelector<HTMLElement>("[data-lp-dock-icon]");
        const hop = hero.querySelector<HTMLElement>("[data-lp-dock-hop]");
        if (stage && deck && mat && icon && hop) setTargets({ stage, deck, mat, icon, hop });
    }, []);

    // Each cat's copies: in the air, and on its spot(s).
    const flying = useRef<(HTMLDivElement | null)[]>([]);
    const spots = useRef<(HTMLDivElement | null)[][]>(CATS.map(() => []));

    useEffect(() => {
        if (!targets) return;
        const { stage, icon, hop } = targets;
        const spotEls = (i: number) => spots.current[i].filter(Boolean) as HTMLDivElement[];
        // The spot in use at this screen size (the others are display: none).
        const spotOf = (i: number) => spotEls(i).find((s) => s.getClientRects().length > 0)?.querySelector("[data-card]");
        const showSpot = (i: number, on: boolean) => spotEls(i).forEach((s) => (s.style.visibility = on ? "visible" : "hidden"));
        const isOut = (i: number) => spotEls(i).some((s) => s.style.visibility === "visible") || flying.current[i]?.style.visibility === "visible";
        const fly = (i: number, on: boolean) => {
            const f = flying.current[i];
            if (f) f.style.visibility = on ? "visible" : "hidden";
        };

        // Reduced motion: sitting on their spots, nothing else.
        if (settled) {
            CATS.forEach((_, i) => {
                fly(i, false);
                showSpot(i, true);
            });
            return;
        }

        let raf = 0;
        const t0 = performance.now();

        if (wantOut) {
            // Intro: the icon hops three times, flinging a cat out at each peak.
            // (A cat caught mid-air by an interrupted outro starts over from the icon.)
            const out = CATS.map((_, i) => spotEls(i).some((s) => s.style.visibility === "visible"));
            CATS.forEach((_, i) => fly(i, false));
            if (out.every(Boolean)) return;
            hop.classList.remove("lp-catch");
            replay(hop, "lp-fling");
            const landed = [...out];
            const frame = () => {
                const t = performance.now() - t0;
                CATS.forEach((_, i) => {
                    if (landed[i]) return;
                    const u = clamp01((t - FLING_AT[i]) / FLY_MS);
                    if (t < FLING_AT[i]) return;
                    const f = flying.current[i];
                    const from = iconBox(icon);
                    const to = boxOf(spotOf(i));
                    if (u >= 1) {
                        fly(i, false);
                        showSpot(i, true);
                        spotEls(i).forEach((s) => replay(s.querySelector<HTMLElement>("[data-squash]"), "lp-land"));
                        landed[i] = true;
                        return;
                    }
                    if (!f || !from || !to) return;
                    fly(i, true);
                    // Toward you: it grows fast as it leaves the glass, then settles onto its spot.
                    // (to.w is CAT_W of the laptop's width, as drawn on the deck.)
                    setFlip(f, flipFrame(u));
                    // Grows fast off the glass, so the tumble is seen big.
                    place(f, stage, from, to, u, easeOut(clamp01(u * 1.5)), (to.w / CAT_W) * FLING_ARC * Math.sin(Math.PI * u) * (1 - 0.35 * u));
                });
                if (landed.some((l) => !l)) raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        } else {
            // Outro: Tux, Ginger, then Void hop back into the icon, which dips to catch each.
            const order = CATS.map((_, i) => i).reverse().filter(isOut);
            if (!order.length) return;
            const home = new Set<number>();
            const frame = () => {
                const t = performance.now() - t0;
                order.forEach((i, k) => {
                    if (home.has(i)) return;
                    const u = clamp01((t - k * HOME_GAP) / HOME_MS);
                    if (t < k * HOME_GAP) return;
                    const f = flying.current[i];
                    const from = boxOf(spotOf(i));
                    const to = iconBox(icon);
                    showSpot(i, false);
                    if (u >= 1) {
                        fly(i, false);
                        hop.classList.remove("lp-fling");
                        replay(hop, "lp-catch");
                        home.add(i);
                        return;
                    }
                    if (!f || !from || !to) return;
                    fly(i, true);
                    setFlip(f, flipFrame(1 - u));
                    f.style.opacity = "1";
                    place(f, stage, from, to, u, easeIn(u), 0.5 * Math.max(from.w, to.w) * 4 * u * (1 - u));
                });
                if (home.size < order.length) raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        }
        return () => cancelAnimationFrame(raf);
    }, [targets, wantOut, settled]);

    return (
        <div ref={rootRef} aria-hidden="true" className="hidden">
            {targets && (
                <>
                    {/* In the air: in the stage, so it can cross from the laptop to the desk and scrolls with both */}
                    {createPortal(
                        <div aria-hidden="true" className="pointer-events-none select-none">
                            {CATS.map((c, i) => (
                                <div
                                    key={c.cat}
                                    ref={(el) => {
                                        flying.current[i] = el;
                                    }}
                                    className="absolute left-0 top-0 z-[45] aspect-square origin-bottom will-change-transform"
                                    style={{ visibility: "hidden" }}
                                >
                                    {/* The flip: one frame per sixth of the flight (setFlip) */}
                                    <span className="absolute inset-0 overflow-hidden">
                                        <img
                                            data-flip
                                            src={`/sprites/${c.cat}-flip-sheet.png`}
                                            alt=""
                                            draggable={false}
                                            className="absolute left-0 top-0 h-full max-w-none [image-rendering:pixelated]"
                                            style={{ width: `${FLIP_FRAMES * 100}%` }}
                                        />
                                    </span>
                                </div>
                            ))}
                        </div>,
                        targets.stage,
                    )}

                    {/* On their spots: upright cards standing in the deck's and the mat's 3D planes */}
                    {(["deck", "mat"] as const).map((surface) =>
                        createPortal(
                            CATS.flatMap((c, i) =>
                                c.spots.map((s, k) =>
                                    s.on !== surface ? null : (
                                        <div
                                            key={`${c.cat}-${k}`}
                                            ref={(el) => {
                                                spots.current[i][k] = el;
                                            }}
                                            className={`${s.show} absolute w-0 h-0 pointer-events-none [transform-style:preserve-3d]`}
                                            style={{ left: `${s.x}%`, top: `${s.y}%`, visibility: "hidden" }}
                                        >
                                            {/* The cat, stood up out of the surface's tilt to face you (its feet touch the frame's bottom) */}
                                            <div
                                                data-card
                                                className="absolute bottom-0 aspect-square origin-bottom"
                                                style={{
                                                    width: `calc(var(--lw) * ${s.w})`,
                                                    left: `calc(var(--lw) * ${-s.w / 2})`,
                                                    transform: `rotateX(calc(-1 * ${surface === "deck" ? "var(--deck-pitch, var(--pitch, 68deg))" : "var(--pitch, 68deg)"}))`,
                                                }}
                                            >
                                                <span data-squash className="absolute inset-0 origin-bottom">
                                                    <span className="absolute inset-0 origin-bottom">
                                                        <CatBody c={c} done={done} play={play} settled={settled} />
                                                    </span>
                                                </span>
                                                {done && !settled && <Heart delay={c.hop + 140} />}
                                            </div>
                                        </div>
                                    ),
                                ),
                            ),
                            targets[surface],
                            surface,
                        ),
                    )}
                </>
            )}
        </div>
    );
}
