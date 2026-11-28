"use client";

/* eslint-disable @next/next/no-img-element -- pixel art strips, scaled with sharp pixels */

import { breakMs } from "@/components/app-ui/timer-window";
import { BEATS, reached, useShowTime } from "./laptop-show";

/**
 * Void, leaping out of Pawse's dock icon once it opens (laptop-show) and landing
 * on the laptop's keyboard, beside the screen's corner, where it reads while the
 * screen time-lapses through the study session. When the session is done it does
 * its break (the shadow poof, once) and sits.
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

export default function LaptopPopouts() {
    const { beat, e, settled } = useShowTime();
    const done = reached(beat, "done");
    const pose = !done ? "focus" : !settled && e - BEATS.done < breakMs("void") ? "break" : "idle";

    return (
        <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none select-none [--ox:0.685] [--oy:0.58]">
            <div className={`lp-piece lp-leap [--x:0.77] [--y:0.52] [--w:0.2] [--r:1] aspect-square ${reached(beat, "leap") ? "is-on" : ""}`}>
                {pose === "focus" && <Strip src="/sprites/void-body-focus-sheet.png" frames={5} ms={1500} play={!settled} />}
                {pose === "break" && <Strip src="/sprites/void-body-break-sheet.png" frames={7} ms={breakMs("void")} once />}
                {pose === "idle" && <Strip src="/sprites/void-body-idle-sheet.png" frames={5} ms={750} play={!settled} />}
            </div>
        </div>
    );
}
