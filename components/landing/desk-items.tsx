"use client";

/* eslint-disable @next/next/no-img-element -- the pomodoro timer is a pre-rendered picture, drawn pixel-for-pixel */

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

/**
 * What sits on the desk around the laptop, copied from the app-introduction pubmat in pawse-marketing
 * (media-projects/app-introduction, desk-scene.js, option N): a spiral notepad with a blue pen on the left, four
 * sticky notes round the notepad, one more ("4 days until finals") on the right, and the pomodoro timer, the
 * teaser's tomato, standing on the right. The pubmat shows the desk from a low camera with the mat running off the
 * picture; here they are laid out for the website's mat, in laptop widths (--lw) like the cats, so they scale with
 * the laptop at every screen size.
 *
 * They are rendered into the mat ([data-desk-mat]) so they lie in its tilted plane and share its perspective: flat
 * things lie on it (a soft shadow under each, as in the pubmat), the timer stands up out of the tilt like the cats
 * (the same rotateX counter-tilt). Some hang over the mat's edge onto the wood, as on the pubmat. Decorative.
 *
 * The timer's picture (public/images/pomodoro-timer.png) is the teaser's own tomato drawing (pawse-marketing,
 * media-projects/teaser-video/.design/art.js, variant J) with its contact shadow removed.
 */

/** Placement in the mat's plane: centre as % across and % from the back edge, width in laptop widths, turn in degrees. */
type Place = { x: number; y: number; w: number; rot: number };

const SOFT = "0 0.4cqw 0.8cqw rgb(40 20 10/0.28), 0 0.08cqw 0.2cqw rgb(40 20 10/0.3)";

const flat = (p: Place, z = 0): CSSProperties => ({
    left: `${p.x}%`,
    top: `${p.y}%`,
    width: `calc(var(--lw) * ${p.w})`,
    transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
    zIndex: z,
});

/** A sticky note: paper colour and its handwriting (lines of text), as on the pubmat. */
function Sticky({ place, paper, text, size = 1 }: { place: Place; paper: string; text: string; size?: number }) {
    return (
        <div className="absolute aspect-square" style={{ ...flat(place, 1), background: paper, boxShadow: SOFT }}>
            <span
                className="absolute left-[14%] top-[12%] whitespace-pre font-hand font-bold leading-[1.2] text-[rgb(70_76_96/0.7)]"
                style={{ fontSize: `calc(var(--lw) * ${0.033 * size})` }}
            >
                {text}
            </span>
        </div>
    );
}

export default function DeskItems() {
    const rootRef = useRef<HTMLDivElement>(null);
    const [mat, setMat] = useState<Element | null>(null);
    useLayoutEffect(() => {
        const hero = rootRef.current?.closest("section") ?? document;
        setMat(hero.querySelector("[data-desk-mat]"));
    }, []);

    return (
        <div ref={rootRef} aria-hidden="true" className="hidden">
            {mat &&
                createPortal(
                    <div className="pointer-events-none select-none [container-type:inline-size] absolute inset-0 [transform-style:preserve-3d]">
                        {/* Left side: sticky notes on the wood and the mat's corner, one hanging over the desk's front edge (as the pubmat lets things run off its frame); the notepad and pen lie on the empty mat in front of the laptop */}
                        <Sticky place={{ x: -5, y: 40, w: 0.125, rot: 8 }} paper="#E4D8FB" text={"nice!\ngoing\ngreat"} />
                        <Sticky place={{ x: 4, y: 66, w: 0.13, rot: -4 }} paper="#FFEFA1" text={"sounds\ncoat swap\nnew coats"} size={0.85} />
                        <Sticky place={{ x: -7, y: 62, w: 0.14, rot: -9 }} paper="#FFE0CC" text={"vet visit\nTue 3pm"} />
                        <Sticky place={{ x: 9, y: 101, w: 0.15, rot: -5 }} paper="#CDEFD6" text={"to do:\ntest Pawse\nreview notes"} size={0.85} />

                        {/* The spiral notepad: ruled page, a blue cover strip with rings, the paw stamp, a few lines in pen */}
                        <div
                            className="absolute aspect-[226/305] rounded-[0.6cqw]"
                            style={{
                                ...flat({ x: 24, y: 91, w: 0.27, rot: -5 }, 2),
                                backgroundColor: "#fbf8f0",
                                backgroundImage: "repeating-linear-gradient(transparent 0 2.2cqw, #bcd3ec 2.2cqw 2.4cqw)",
                                boxShadow: SOFT,
                            }}
                        >
                            <div className="absolute inset-x-0 top-0 h-[7%] rounded-t-[0.6cqw] bg-[#2f5d8a]" />
                            <div className="absolute inset-x-[6%] top-[1%] h-[6%] bg-[radial-gradient(circle_at_50%_60%,#6f6a64_0_28%,transparent_32%)] [background-size:12%_100%]" />
                            <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute left-[62%] top-[66%] w-[24%] -translate-x-1/2 text-[#2368B0] opacity-55" fill="currentColor">
                                <circle cx="5" cy="11" r="2.2" />
                                <circle cx="9.5" cy="6" r="2.2" />
                                <circle cx="15" cy="6" r="2.2" />
                                <circle cx="19.5" cy="11" r="2.2" />
                                <path d="M12 11.5c-3.2 0-6 3.1-6 5.6 0 1.8 1.4 2.9 3 2.9 1 0 1.9-.5 3-.5s2 .5 3 .5c1.6 0 3-1.1 3-2.9 0-2.5-2.8-5.6-6-5.6z" />
                            </svg>
                            <span
                                className="absolute left-[9%] top-[13%] whitespace-pre font-hand font-bold leading-[1.45] text-[rgb(70_76_96/0.7)]"
                                style={{ fontSize: "calc(var(--lw) * 0.036)" }}
                            >
                                {"Today\nch. 4\nlab report\n25 + 5"}
                            </span>
                        </div>

                        {/* The blue pen, lying on the mat between the notepad and the laptop */}
                        <div
                            className="absolute h-[calc(var(--lw)*0.022)] rounded-full bg-[linear-gradient(180deg,#14517f,#2f97dc_22%,#b9e4ff_42%,#46acea_60%,#1d70ab_84%,#135079)]"
                            style={{ ...flat({ x: 38, y: 90, w: 0.25, rot: 78 }, 3), boxShadow: SOFT }}
                        >
                            <span className="absolute right-0 top-0 h-full w-[13%] rounded-r-full bg-[linear-gradient(180deg,#6d747e,#fff_34%,#b9c0ca_60%,#555b65)]" />
                            <span className="absolute left-[34%] top-0 h-full w-[2.5%] bg-[linear-gradient(180deg,#6d747e,#fff_34%,#b9c0ca_60%,#555b65)]" />
                        </div>

                        {/* Right of the laptop: one more note, and the pomodoro timer */}
                        <Sticky place={{ x: 105, y: 80, w: 0.14, rot: 7 }} paper="#FFEFA1" text={"4 days\nuntil\nfinals"} />
                        {/* Its contact shadow lies on the mat; the timer itself stands up out of the mat's tilt, like the cats */}
                        <span
                            className="absolute block rounded-[50%] bg-[rgb(40_20_10/0.5)] blur-[0.35cqw]"
                            style={{ left: "105%", top: "52%", width: "calc(var(--lw) * 0.22)", height: "calc(var(--lw) * 0.065)", transform: "translate(-50%, -50%)", zIndex: 1 }}
                        />
                        <div className="absolute w-0 h-0 [transform-style:preserve-3d]" style={{ left: "105%", top: "52%", zIndex: 2 }}>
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
                    mat,
                )}
        </div>
    );
}
