"use client";

/* eslint-disable @next/next/no-img-element -- the pomodoro timer is a pre-rendered picture, drawn pixel-for-pixel */

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

/**
 * What sits on the desk around the laptop, copied from the app-introduction pubmat in pawse-marketing
 * (media-projects/app-introduction, desk-scene.js, option N): four sticky notes on the left, one more ("4 days
 * until finals") on the right, and the pomodoro timer, the teaser's tomato, standing at the back right, half hidden
 * behind the laptop. (The pubmat's notepad and pen were tried and left out.)
 *
 * The sticky notes lie on the felt mat ([data-desk-mat]), in the strips either side of the laptop, so they share the
 * mat's tilted plane and are drawn over it. The timer stands on the wood behind the mat, in the desk top's plane
 * ([data-desk-top]), upright out of the tilt like the cats (the same rotateX counter-tilt). Sizes are in laptop
 * widths (--lw), like the cats, so it all scales with the laptop at every screen size. Decorative.
 *
 * The timer's picture (public/images/pomodoro-timer.png) is the teaser's own tomato drawing (pawse-marketing,
 * media-projects/teaser-video/.design/art.js, variant J) with its contact shadow removed.
 */

/** Placement on the mat: centre as % across and % down from its back edge, width in laptop widths, turn in degrees. */
type Place = { x: number; y: number; w: number; rot: number };

/** Where the timer's front edge (laptop widths: across from the desk's middle, down from its back edge) meets the wood: right of the laptop's edge (0.5 lw from the middle), well behind the mat. */
const TIMER = { x: 0.72, y: 0.3 };

const SOFT = "0 0.4cqw 0.8cqw rgb(40 20 10/0.28), 0 0.08cqw 0.2cqw rgb(40 20 10/0.3)";

/**
 * The timer's spot, plus an offset (laptop widths) for its shadows. Its distance from the desk's middle is capped by
 * the desk's own width (the desk is narrower, in laptop widths, on smaller windows), keeping its whole base on the wood.
 */
const timerAt = (dx: number, y: number): CSSProperties => ({
    left: `calc(50% + min(var(--lw) * ${TIMER.x}, 50% - var(--lw) * 0.13) + var(--lw) * ${dx})`,
    top: `calc(var(--lw) * ${y})`,
});

const flat = (p: Place, z = 0): CSSProperties => ({
    left: `${p.x}%`,
    top: `${p.y}%`,
    width: `calc(var(--lw) * ${p.w})`,
    transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
    zIndex: z,
});

/**
 * A sticky note: paper colour and its handwriting (lines of text), as on the pubmat. The writing is sized to fit
 * inside the paper: its longest line within 72% of the note's width (the handwriting font is about 0.52em a
 * character) and all its lines within 70% of its height, never bigger than 0.2 of the note's width, and the
 * note clips anything left over.
 */
function Sticky({ place, paper, text }: { place: Place; paper: string; text: string }) {
    const lines = text.split("\n");
    const longest = Math.max(...lines.map((l) => l.length));
    const fit = Math.min((0.72 * place.w) / (longest * 0.52), (0.7 * place.w) / (lines.length * 1.2), 0.2 * place.w);
    return (
        <div className="absolute aspect-square overflow-hidden" style={{ ...flat(place, 1), background: paper, boxShadow: SOFT }}>
            <span
                className="absolute left-[12%] top-[12%] whitespace-pre font-hand font-bold leading-[1.2] text-[rgb(70_76_96/0.7)]"
                style={{ fontSize: `calc(var(--lw) * ${fit.toFixed(4)})` }}
            >
                {text}
            </span>
        </div>
    );
}

export default function DeskItems() {
    const rootRef = useRef<HTMLDivElement>(null);
    const [desk, setDesk] = useState<Element | null>(null);
    const [mat, setMat] = useState<Element | null>(null);
    useLayoutEffect(() => {
        const hero = rootRef.current?.closest("section") ?? document;
        setDesk(hero.querySelector("[data-desk-top]"));
        setMat(hero.querySelector("[data-desk-mat]"));
    }, []);

    return (
        <div ref={rootRef} aria-hidden="true" className="hidden">
            {desk &&
                createPortal(
                    <div className="pointer-events-none select-none [container-type:inline-size] absolute inset-0 [transform-style:preserve-3d]">
                        {/*
                          The timer's shadows lie in the desk's plane, so they foreshorten and move with its tilt as the
                          page scrolls. A round base is a circle in that plane (not a flat ellipse, which the tilt would
                          squash to a sliver): the timer's front silhouette stands at the circle's front edge, so the circle
                          is centred a radius behind where the picture's bottom meets the wood. The cast shadow is the same
                          circle stretched towards the front left, away from the window's light at the back right.
                        */}
                        <span
                            className="absolute block rounded-[50%] bg-[rgb(40_20_10/0.3)] blur-[0.9cqw]"
                            style={{ ...timerAt(-0.045, TIMER.y - 0.05), width: "calc(var(--lw) * 0.3)", height: "calc(var(--lw) * 0.17)", transform: "translate(-50%, -50%) rotate(-16deg)", zIndex: 1 }}
                        />
                        <span
                            className="absolute block rounded-[50%] bg-[rgb(40_20_10/0.55)] blur-[0.35cqw]"
                            style={{ ...timerAt(0, TIMER.y - 0.07), width: "calc(var(--lw) * 0.16)", height: "calc(var(--lw) * 0.16)", transform: "translate(-50%, -50%)", zIndex: 1 }}
                        />
                        <div className="absolute w-0 h-0 [transform-style:preserve-3d]" style={{ ...timerAt(0, TIMER.y), zIndex: 2 }}>
                            <img
                                src="/images/pomodoro-timer.png"
                                alt=""
                                draggable={false}
                                width={572}
                                height={482}
                                className="absolute bottom-[calc(var(--lw)*0.005)] block h-auto origin-bottom max-w-none"
                                style={{
                                    width: "calc(var(--lw) * 0.2)",
                                    left: "calc(var(--lw) * -0.1)",
                                    transform: "rotateX(calc(-1 * var(--pitch, 68deg)))",
                                }}
                            />
                        </div>
                    </div>,
                    desk,
                )}
            {mat &&
                createPortal(
                    <div className="pointer-events-none select-none [container-type:inline-size] absolute inset-0 [transform-style:preserve-3d]">
                        {/* The mat's left edge, beside the laptop: a messy pile of sticky notes at the left of the laptop, overlapping, some hanging over the mat's edge onto the desk, and one yellow note further up the right */}
                        <Sticky place={{ x: -1, y: 73, w: 0.165, rot: -9 }} paper="#FFE0CC" text={"vet visit\nTue 3pm"} />
                        <Sticky place={{ x: 2.5, y: 57, w: 0.175, rot: 5 }} paper="#FFEFA1" text={"sounds\ncoat swap\nnew coats"} />
                        <Sticky place={{ x: 0.5, y: 41, w: 0.165, rot: -4 }} paper="#CDEFD6" text={"to do:\ntest Pawse\nreview notes"} />
                        <Sticky place={{ x: 1.5, y: 24, w: 0.165, rot: 8 }} paper="#E4D8FB" text={"nice!\ngoing\ngreat"} />
                        <Sticky place={{ x: 100, y: 64, w: 0.175, rot: -6 }} paper="#FFEFA1" text={"4 days\nuntil\nfinals"} />
                    </div>,
                    mat,
                )}
        </div>
    );
}
