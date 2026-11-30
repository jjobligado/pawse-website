"use client";

/* eslint-disable @next/next/no-img-element -- pixel art strips, scaled with sharp pixels */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { breakMs, type TimerCat } from "@/components/app-ui/timer-window";
import { BEATS, reached, useShowTime } from "./laptop-show";

/**
 * Void, Ginger and Tux coming out of Pawse and out of the laptop, once it opens
 * (laptop-show's leap beat):
 *
 * 1. On the screen: as Pawse's small timer window appears, the three peek over its
 *    top edge (head-peek strips), climb up and sit on it, small, as part of the app.
 * 2. One by one each crouches and jumps out through the glass (a glint where it
 *    leaves): it grows as it comes toward you and arcs down onto its spot.
 * 3. On the spot: Void on the keyboard deck's palm rest, Ginger and Tux on the felt
 *    mat either side of the laptop (on phones, where the mat is hidden behind the
 *    laptop, Ginger takes the deck's left end and Tux the trackpad). There they stand
 *    IN the deck's and the mat's own 3D planes, as upright cards (billboards) with
 *    a contact shadow lying on the surface, so as the camera pitches, the scene
 *    zooms and the mat sinks while scrolling, they stay on their spot with the
 *    right perspective, size and depth.
 *
 * The three copies of each cat (on the screen, in the air, on its spot) are
 * rendered into their places with portals: the screen slot (laptop-desktop's
 * [data-lp-screen-cats]), the deck ([data-laptop-deck]) and the mat
 * ([data-desk-mat]) in the hero, and the page (the flight, fixed, so it can cross
 * from the laptop's layer to the desk's). The flight is measured from the live
 * positions of where it leaves and lands, every frame, so it stays true even if
 * the page scrolls mid-jump.
 *
 * When the laptop lifts off the desk (scrolling back up) or the show is replayed,
 * the cats hop back into the screen; on landing again they come out again. With
 * reduced motion they simply sit on their spots. Each does its focus loop through
 * the session, its own break once at the end (Void's shadow poof, Ginger's
 * zoomies, Tux's grooming), then idles.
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
    /** On the screen: its centre across the screen (cqw), sitting on Pawse's timer window. */
    sx: number;
    /** ms after Pawse opens (its window appearing): it peeks, then jumps. */
    peek: number;
    jump: number;
    spots: Spot[];
};

const CATS: Cat[] = [
    {
        cat: "void",
        focus: [5, 1500],
        idle: [5, 750],
        brk: 7,
        sx: 81.5,
        peek: 500,
        jump: 1500,
        spots: [{ on: "deck", x: 85, y: 80, w: 0.18, show: "block" }],
    },
    {
        cat: "ginger",
        focus: [3, 900],
        idle: [5, 750],
        brk: 9,
        sx: 74.8,
        peek: 640,
        jump: 1900,
        spots: [
            { on: "mat", x: 5, y: 52, w: 0.16, show: "hidden sm:block" },
            { on: "deck", x: 15, y: 80, w: 0.17, show: "sm:hidden" },
        ],
    },
    {
        cat: "tux",
        focus: [5, 1500],
        idle: [4, 600],
        brk: 10,
        sx: 88.2,
        peek: 780,
        jump: 2300,
        spots: [
            { on: "mat", x: 95, y: 52, w: 0.16, show: "hidden sm:block" },
            { on: "deck", x: 52, y: 80, w: 0.14, show: "sm:hidden" },
        ],
    },
];

/** The cats' size on the screen (cqw) and the top of Pawse's timer window they sit on (laptop-desktop). */
const SCREEN_W = 6.4;
const WINDOW_TOP = 43;
const PEEK_MS = 480;
const CROUCH_MS = 220;
const FLY_MS = 900;
const HOME_MS = 550;

type Stage = "hidden" | "peek" | "sit" | "crouch" | "air" | "spot";

/** Where cat `c` is, `t` ms after Pawse opened. */
function stageAt(c: Cat, t: number): Stage {
    if (t < c.peek) return "hidden";
    if (t < c.peek + PEEK_MS) return "peek";
    if (t < c.jump - CROUCH_MS) return "sit";
    if (t < c.jump) return "crouch";
    if (t < c.jump + FLY_MS) return "air";
    return "spot";
}

const clamp01 = (u: number) => Math.min(Math.max(u, 0), 1);
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeIn = (u: number) => u * u;

/** A box on screen: its bottom centre and width (the cats are square). */
type Box = { x: number; y: number; w: number };
const boxOf = (el: Element | null | undefined): Box | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 ? { x: r.left + r.width / 2, y: r.bottom, w: r.width } : null;
};

/** Places the flying copy between two boxes, `u` of the way, on an arc `lift` × its width high, growing or shrinking as it goes. */
function place(el: HTMLElement, from: Box, to: Box, u: number, size: number, lift: number, tilt: number) {
    const w = from.w + (to.w - from.w) * size;
    const x = from.x + (to.x - from.x) * u;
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
    // Out while Pawse is open and the laptop is on the desk.
    const wantOut = reached(beat, "leap") && show.landed && !settled;

    // The places in the hero the cats are rendered into.
    const rootRef = useRef<HTMLDivElement>(null);
    const [targets, setTargets] = useState<{ screen: Element; deck: Element; mat: Element } | null>(null);
    useLayoutEffect(() => {
        const hero = rootRef.current?.closest("section") ?? document;
        const screen = hero.querySelector("[data-lp-screen-cats]");
        const deck = hero.querySelector("[data-laptop-deck]");
        const mat = hero.querySelector("[data-desk-mat]");
        if (screen && deck && mat) setTargets({ screen, deck, mat });
    }, []);

    // Each cat's three copies.
    const onScreen = useRef<(HTMLDivElement | null)[]>([]);
    const glints = useRef<(HTMLSpanElement | null)[]>([]);
    const flying = useRef<(HTMLDivElement | null)[]>([]);
    const spots = useRef<(HTMLDivElement | null)[][]>(CATS.map(() => []));

    // Which copy of each cat shows; the flights are drawn every frame.
    useEffect(() => {
        if (!targets) return;
        const peekImg = (i: number) => onScreen.current[i]?.querySelector<HTMLElement>("[data-peek]");
        const sitImg = (i: number) => onScreen.current[i]?.querySelector<HTMLElement>("[data-sit]");
        const spotEls = (i: number) => spots.current[i].filter(Boolean) as HTMLDivElement[];
        // The spot in use at this screen size (the others are display: none).
        const spotOf = (i: number) => spotEls(i).find((s) => s.getClientRects().length > 0)?.querySelector("[data-card]");
        const showSpot = (i: number, on: boolean) => spotEls(i).forEach((s) => (s.style.visibility = on ? "visible" : "hidden"));
        const showScreen = (i: number, stage: Stage | "hidden") => {
            const el = onScreen.current[i];
            if (!el) return;
            el.style.visibility = stage === "peek" || stage === "sit" || stage === "crouch" ? "visible" : "hidden";
            const p = peekImg(i);
            const s = sitImg(i);
            if (p) p.style.display = stage === "peek" ? "block" : "none";
            if (s) s.style.display = stage === "sit" || stage === "crouch" ? "block" : "none";
            el.classList.toggle("is-crouching", stage === "crouch");
        };
        const hideFlying = (i: number) => {
            const f = flying.current[i];
            if (f) f.style.visibility = "hidden";
        };

        // Reduced motion: sitting on their spots, nothing else.
        if (settled) {
            CATS.forEach((_, i) => {
                showScreen(i, "hidden");
                hideFlying(i);
                showSpot(i, true);
            });
            return;
        }

        let raf = 0;
        const t0 = performance.now();
        const last: (Stage | null)[] = CATS.map(() => null);

        if (wantOut) {
            // Coming out (first time Pawse opens, or landing again): peek, sit, crouch, jump, land.
            const frame = () => {
                const t = performance.now() - t0;
                let busy = false;
                CATS.forEach((c, i) => {
                    const stage = stageAt(c, t);
                    if (stage !== "spot") busy = true;
                    if (stage !== last[i]) {
                        showScreen(i, stage);
                        if (stage === "peek") replay(peekImg(i)?.querySelector("img"), "lp-peek");
                        if (stage === "air") replay(glints.current[i], "lp-glint");
                        if (stage === "spot") {
                            hideFlying(i);
                            showSpot(i, true);
                            spotEls(i).forEach((s) => replay(s.querySelector<HTMLElement>("[data-squash]"), "lp-land"));
                        } else showSpot(i, false);
                        last[i] = stage;
                    }
                    const f = flying.current[i];
                    if (stage === "air" && f) {
                        const from = boxOf(sitImg(i)?.parentElement);
                        const to = boxOf(spotOf(i));
                        if (from && to) {
                            const u = clamp01((t - c.jump) / FLY_MS);
                            f.style.visibility = "visible";
                            // Toward you: it grows fast as it leaves the glass, then settles onto its spot.
                            place(f, from, to, u, easeOut(u) * (1 + 0.14 * Math.sin(Math.PI * u)), 0.55, to.x < from.x ? -10 : 10);
                        }
                    }
                });
                if (busy) raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        } else {
            // Going home (the laptop lifts off, or Replay): any cat out hops back into the screen and vanishes.
            const out = CATS.map((_, i) => spotEls(i).some((s) => s.style.visibility === "visible") || flying.current[i]?.style.visibility === "visible");
            CATS.forEach((_, i) => {
                showScreen(i, "hidden");
                if (!out[i]) hideFlying(i);
            });
            const frame = () => {
                const u = clamp01((performance.now() - t0) / HOME_MS);
                CATS.forEach((_, i) => {
                    if (!out[i]) return;
                    const f = flying.current[i];
                    const from = boxOf(spotOf(i));
                    const to = boxOf(sitImg(i)?.parentElement);
                    showSpot(i, false);
                    if (!f || !from || !to) return;
                    f.style.visibility = u < 1 ? "visible" : "hidden";
                    place(f, from, to, easeIn(u), easeIn(u), 0.35, 0);
                });
                if (u < 1) raf = requestAnimationFrame(frame);
            };
            if (out.some(Boolean)) raf = requestAnimationFrame(frame);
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
                    {/* On the screen: peeking over Pawse's timer window, then sitting on it */}
                    {createPortal(
                        CATS.map((c, i) => (
                            <div
                                key={c.cat}
                                ref={(el) => {
                                    onScreen.current[i] = el;
                                }}
                                className="lp-screen-cat absolute aspect-square"
                                style={{ left: `${c.sx - SCREEN_W / 2}cqw`, top: `${WINDOW_TOP - SCREEN_W}cqw`, width: `${SCREEN_W}cqw`, visibility: "hidden" }}
                            >
                                <span data-peek className="absolute inset-0 overflow-hidden" style={{ display: "none" }}>
                                    <img src={`/sprites/${c.cat}-head-peek-sheet.png`} alt="" draggable={false} className="absolute left-0 top-0 h-full w-[400%] max-w-none [image-rendering:pixelated]" />
                                </span>
                                <span data-sit className="absolute inset-0" style={{ display: "none" }}>
                                    <Strip src={`/sprites/${c.cat}-body-idle-sheet.png`} frames={c.idle[0]} ms={c.idle[1]} />
                                </span>
                                {/* A glint on the glass where it jumps out */}
                                <span
                                    ref={(el) => {
                                        glints.current[i] = el;
                                    }}
                                    className="absolute -inset-[40%] rounded-full opacity-0 bg-[radial-gradient(closest-side,rgb(255_255_255/0.85),rgb(255_255_255/0.25)_55%,transparent)]"
                                />
                            </div>
                        )),
                        targets.screen,
                    )}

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
                                            {/* The cat, stood up out of the surface's tilt to face you */}
                                            <div
                                                data-card
                                                className="absolute bottom-0 aspect-square origin-bottom"
                                                style={{
                                                    width: `calc(var(--lw) * ${s.w})`,
                                                    left: `calc(var(--lw) * ${-s.w / 2})`,
                                                    // The sprites' feet sit a little above the frame's bottom edge.
                                                    marginBottom: `calc(var(--lw) * ${-s.w * 0.06})`,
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
