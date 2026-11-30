"use client";

/* eslint-disable @next/next/no-img-element -- pixel art strips, scaled with sharp pixels */

import { useState } from "react";
import { breakMs } from "@/components/app-ui/timer-window";
import type { TimerCat } from "@/components/app-ui/timer-window";
import { BEATS, reached, useShowTime } from "./laptop-show";

/**
 * The three cats leaping out of Pawse's dock icon once it opens (laptop-show), one
 * after another: Void lands on the laptop's keyboard, beside the screen's corner;
 * Ginger and Tux land on the desk either side of the laptop (on narrower screens,
 * where the desk's sides are cut off, Ginger takes the keyboard's other end and
 * Tux sits on the lid). They work along while the screen time-lapses through the
 * session; when it's done each does its own break once (Void's shadow poof,
 * Ginger's zoomies, Tux's grooming) and sits.
 *
 * Sits over the laptop in its own layer (the screen clips its content), placed in
 * --lw (the laptop's width), so it lands, leans in and scrolls with the laptop; on
 * the keyboard it stays in view in the narrow screens' close-up too. It leaves
 * from the dock icon (--ox/--oy) small, arcs up and lands with a squash
 * (.lp-leap in globals.css).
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

/** Each cat's strips (64px frames: focus, break, idle) and when it leaves the icon. */
const CATS: { cat: TimerCat; focus: [number, number]; brk: number; idle: [number, number]; delay: number; place: string }[] = [
    // Void: on the keyboard's right end.
    { cat: "void", focus: [5, 1500], brk: 7, idle: [5, 750], delay: 0, place: "[--x:0.77] [--y:0.52] [--w:0.2]" },
    // Ginger: on the desk left of the laptop (the keyboard's left end below lg).
    { cat: "ginger", focus: [3, 900], brk: 9, idle: [5, 750], delay: 180, place: "[--x:0.03] [--y:0.52] [--w:0.2] lg:[--x:-0.25] lg:[--y:0.6] lg:[--w:0.21]" },
    // Tux: on the desk right of the laptop (on the lid's top edge below lg).
    { cat: "tux", focus: [5, 1500], brk: 10, idle: [4, 600], delay: 360, place: "[--x:0.06] [--y:-0.135] [--w:0.15] lg:[--x:1.04] lg:[--y:0.6] lg:[--w:0.21]" },
];

export default function LaptopPopouts() {
    const { beat, e, show } = useShowTime();
    const settled = show.settled;
    const done = reached(beat, "done");
    // Out while the laptop is on the desk; when it lifts off (scrolling back up) the
    // cats hop back into the dock icon, and leap out again when it lands.
    // (On Replay too: once out, they hop home rather than vanishing.)
    const opened = reached(beat, "leap");
    const [wasOut, setWasOut] = useState(false);
    if (opened && !wasOut) setWasOut(true);
    const out = opened && (show.landed || settled);
    const home = !out && wasOut;
    const play = !settled && !show.userPaused;

    return (
        <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none select-none [--ox:0.655] [--oy:0.58]">
            {CATS.map(({ cat, focus, brk, idle, delay, place }) => {
                const pose = !done ? "focus" : !settled && e - BEATS.done < breakMs(cat) ? "break" : "idle";
                return (
                    <div
                        key={cat}
                        className={`lp-piece lp-leap ${place} [--r:1] aspect-square ${out ? "is-on" : home ? "is-home" : ""}`}
                        style={{ animationDelay: out && !settled ? `${delay}ms` : undefined }}
                    >
                        {pose === "focus" && <Strip src={`/sprites/${cat}-body-focus-sheet.png`} frames={focus[0]} ms={focus[1]} play={play} />}
                        {pose === "break" && <Strip src={`/sprites/${cat}-body-break-sheet.png`} frames={brk} ms={breakMs(cat)} once />}
                        {pose === "idle" && <Strip src={`/sprites/${cat}-body-idle-sheet.png`} frames={idle[0]} ms={idle[1]} play={play} />}
                    </div>
                );
            })}
        </div>
    );
}
