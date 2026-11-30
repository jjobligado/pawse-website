"use client";

/* eslint-disable @next/next/no-img-element -- pixel art strips, scaled with sharp pixels */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { breakMs, type TimerCat } from "@/components/app-ui/timer-window";
import { BEATS, reached, useShowTime } from "./laptop-show";

/**
 * Void, Ginger and Tux flung out of Pawse's dock icon when it's clicked
 * (laptop-show's open beat), and back into it when they leave.
 *
 * Intro, the launch fling: the click sets off the icon's launch bounce, three
 * hops, and each hop flings a cat out at its peak (Void, then Ginger, then Tux).
 * Each leaves the icon tiny, arcs out through the screen's glass, growing as it
 * comes toward you, and lands on its spot with a squash.
 *
 * Outro, the same in reverse (the laptop lifts off the desk, or Replay): Tux,
 * then Ginger, then Void hop back along their arcs, shrinking into the icon,
 * which dips to catch each one. On landing again they're flung out again.
 *
 * Their spots: Void on the keyboard deck's palm rest, Ginger and Tux on the felt
 * mat either side of the laptop (on phones, where the mat is hidden behind the
 * laptop, Ginger takes the deck's left end and Tux the trackpad). There they stand
 * IN the deck's and the mat's own 3D planes, as upright cards (billboards) with a
 * contact shadow lying on the surface, so as the camera pitches, the scene zooms
 * and the mat sinks while scrolling, they stay on their spot with the right
 * perspective, size and depth. Sizes are set so all three look about the same
 * on screen (Void a touch bigger, being nearer).
 *
 * Each cat has two copies, rendered into place with portals: on its spot (the
 * deck, [data-laptop-deck], or the mat, [data-desk-mat]) and in the air (fixed to
 * the page, so it can cross from the laptop's layer to the desk's). The flight is
 * measured every frame from the live positions of the dock icon
 * ([data-lp-dock-icon], in laptop-desktop) and the spot, so it stays true even if
 * the page scrolls mid-jump. The icon's hops and catches play on its wrapper
 * ([data-lp-dock-hop]), from here, so they always match the cats.
 *
 * With reduced motion they simply sit on their spots. Each does its focus loop
 * through the session, its own break once at the end (Void's shadow poof,
 * Ginger's zoomies, Tux's grooming), then idles.
 *
 * Decorative: the laptop screen's label describes the scene.
 */

/** A sprite strip of 64px frames filling its box, looping or played once. */
function Strip({ src, frames, ms, once = false, play = true }: { src: string; frames: number; ms: number; once?: boolean; play?: boolean }) {
    return (
        <span className="absolute inset-0 overflow-hidden">
            <img
                src={src}
                alt=""
                draggable={false}
                className="absolute left-0 top-0 h-full max-w-none [image-rendering:pixelated]"
                style={{
                    width: `${frames * 100}%`,
                    animation: play ? `sprite-loop ${ms}ms steps(${frames}) ${once ? "1 both" : "infinite"}` : undefined,
                }}
            />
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
    /** Strips: [frames, ms] for focus and idle; frames for the break (its length is breakMs). */
    focus: [number, number];
    idle: [number, number];
    brk: number;
    spots: Spot[];
};

/** In fling order (the outro runs it backwards). */
const CATS: Cat[] = [
    {
        cat: "void",
        focus: [5, 1500],
        idle: [5, 750],
        brk: 7,
        spots: [{ on: "deck", x: 85, y: 80, w: 0.155, show: "block" }],
    },
    {
        cat: "ginger",
        focus: [3, 900],
        idle: [5, 750],
        brk: 9,
        spots: [
            // A little in front of Tux, so the two aren't lined up. (The mat is wider from lg: there, further out from the laptop.)
            { on: "mat", x: 7, y: 69, w: 0.18, show: "hidden sm:block lg:hidden" },
            { on: "mat", x: 8.5, y: 69, w: 0.18, show: "hidden lg:block" },
            { on: "deck", x: 15, y: 80, w: 0.15, show: "sm:hidden" },
        ],
    },
    {
        cat: "tux",
        focus: [5, 1500],
        idle: [4, 600],
        brk: 10,
        spots: [
            { on: "mat", x: 93, y: 56, w: 0.19, show: "hidden sm:block lg:hidden" },
            { on: "mat", x: 91.5, y: 56, w: 0.19, show: "hidden lg:block" },
            { on: "deck", x: 52, y: 80, w: 0.15, show: "sm:hidden" },
        ],
    },
];

/**
 * The icon's launch bounce (.lp-fling in globals.css, 1.3s) peaks at 20%, 50% and
 * 78%: a cat leaves at each peak (ms after the click).
 */
const FLING_AT = [260, 650, 1010];
const FLY_MS = 900;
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

/** Places the flying copy between two boxes, `u` of the way, on an arc `lift` × the larger width high, sized `size` of the way. */
function place(el: HTMLElement, from: Box, to: Box, u: number, size: number, lift: number, tilt: number) {
    const w = from.w + (to.w - from.w) * size;
    const x = from.x + (to.x - from.x) * easeInOut(u);
    const y = from.y + (to.y - from.y) * u - lift * Math.max(from.w, to.w) * 4 * u * (1 - u);
    el.style.width = `${w.toFixed(1)}px`;
    el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - w).toFixed(1)}px, 0) rotate(${(tilt * Math.sin(Math.PI * u)).toFixed(2)}deg)`;
}

/** Restarts a one-off CSS animation on an element. */
function replay(el: HTMLElement | null | undefined, cls: string) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
}

export default function LaptopPopouts() {
    const { beat, e, show } = useShowTime();
    const settled = show.settled;
    const done = reached(beat, "done");
    const play = !settled && !show.userPaused;
    // Out once Pawse is clicked, while the laptop is on the desk.
    const wantOut = reached(beat, "open") && show.landed && !settled;

    // The places in the hero the cats are rendered into, and the dock icon they come out of.
    const rootRef = useRef<HTMLDivElement>(null);
    const [targets, setTargets] = useState<{ deck: Element; mat: Element; icon: HTMLElement; hop: HTMLElement } | null>(null);
    useLayoutEffect(() => {
        const hero = rootRef.current?.closest("section") ?? document;
        const deck = hero.querySelector("[data-laptop-deck]");
        const mat = hero.querySelector("[data-desk-mat]");
        const icon = hero.querySelector<HTMLElement>("[data-lp-dock-icon]");
        const hop = hero.querySelector<HTMLElement>("[data-lp-dock-hop]");
        if (deck && mat && icon && hop) setTargets({ deck, mat, icon, hop });
    }, []);

    // Each cat's copies: in the air, and on its spot(s).
    const flying = useRef<(HTMLDivElement | null)[]>([]);
    const spots = useRef<(HTMLDivElement | null)[][]>(CATS.map(() => []));

    useEffect(() => {
        if (!targets) return;
        const { icon, hop } = targets;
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
                    // Toward you: it grows fast as it leaves the glass, overshoots a touch, then settles onto its spot.
                    place(f, from, to, u, easeOut(u) * (1 + 0.12 * Math.sin(Math.PI * u)), 0.6, to.x < from.x ? -12 : 12);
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
                    place(f, from, to, u, easeIn(u), 0.5, from.x < to.x ? 12 : -12);
                });
                if (home.size < order.length) raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        }
        return () => cancelAnimationFrame(raf);
    }, [targets, wantOut, settled]);

    const poseOf = (c: Cat) => (!done ? "focus" : !settled && e - BEATS.done < breakMs(c.cat) ? "break" : "idle");
    const strip = (c: Cat, pose: "focus" | "break" | "idle") =>
        pose === "focus" ? (
            <Strip src={`/sprites/${c.cat}-body-focus-sheet.png`} frames={c.focus[0]} ms={c.focus[1]} play={play} />
        ) : pose === "break" ? (
            <Strip src={`/sprites/${c.cat}-body-break-sheet.png`} frames={c.brk} ms={breakMs(c.cat)} once />
        ) : (
            <Strip src={`/sprites/${c.cat}-body-idle-sheet.png`} frames={c.idle[0]} ms={c.idle[1]} play={play} />
        );

    return (
        <div ref={rootRef} aria-hidden="true" className="hidden">
            {targets && (
                <>
                    {/* In the air: fixed to the page, so it can cross from the laptop to the desk */}
                    {createPortal(
                        <div aria-hidden="true" className="pointer-events-none select-none">
                            {CATS.map((c, i) => (
                                <div
                                    key={c.cat}
                                    ref={(el) => {
                                        flying.current[i] = el;
                                    }}
                                    className="fixed left-0 top-0 z-[45] aspect-square origin-bottom will-change-transform"
                                    style={{ visibility: "hidden" }}
                                >
                                    <Strip src={`/sprites/${c.cat}-body-idle-sheet.png`} frames={c.idle[0]} ms={c.idle[1]} />
                                </div>
                            ))}
                        </div>,
                        document.body,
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
                                            {/* Contact shadow, lying on the surface (so it foreshortens with it) */}
                                            <span
                                                className="absolute rounded-[50%] bg-[radial-gradient(closest-side,rgb(40_20_10/0.32),rgb(40_20_10/0.14)_60%,transparent)]"
                                                style={{ width: `calc(var(--lw) * ${s.w * 0.8})`, height: `calc(var(--lw) * ${s.w * 0.4})`, left: `calc(var(--lw) * ${-s.w * 0.4})`, top: `calc(var(--lw) * ${-s.w * 0.2})` }}
                                            />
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
                                                    {strip(c, poseOf(c))}
                                                </span>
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
