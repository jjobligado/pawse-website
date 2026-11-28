"use client";

/* eslint-disable @next/next/no-img-element -- pixel art at native size, scaled with sharp pixels */

import { useEffect, useRef, useState } from "react";
import TimerWindow, { breakMs } from "@/components/app-ui/timer-window";
import { BEATS, reached, useLaptopShow, type Beat } from "./laptop-show";

/**
 * Pawse, popping out of the hero laptop once it lands (laptop-show): the timer
 * window, Void leaping out onto the desk, the session fish lining up on the lid,
 * and, after a race to the end of the session, the payoff: a fish fills in, Void's
 * break and its line from the app, and today's focus total.
 *
 * Sits over the laptop in its own layer (the screen clips its content), sized in
 * --lw (the laptop's width), so it lands, leans in and scrolls with the laptop.
 * Each piece leaves from the screen's centre (--fx/--fy, worked out from its
 * place: --x/--y/--w, and --r = height ÷ width) small and tilted, overshoots
 * toward you, then settles (.lp-piece, globals.css).
 *
 * Desktop (lg+): the timer window on the wall left of the laptop, Void on the desk
 * to its right with the bubble above. Narrower screens crop the desk's ends in the
 * close-up, so the pieces land overlapping the lid's edges instead (sides swapped
 * so the bubble's tail, on its left, still points at Void).
 *
 * Decorative: the laptop screen's label describes the scene.
 */

const WIN_W = 294;
const WIN_H = 422;
const SESSION = 50 * 60;
const BREAK = 10 * 60;

/** Seconds left on the Pawse clock, `e` ms into the show. */
function timeLeft(e: number) {
    const raceFrom = SESSION - (BEATS.race - BEATS.timer) / 1000;
    if (e < BEATS.timer) return SESSION;
    if (e < BEATS.race) return SESSION - (e - BEATS.timer) / 1000;
    if (e < BEATS.later) {
        const p = (e - BEATS.race) / (BEATS.later - BEATS.race);
        return raceFrom * (1 - p * p);
    }
    if (e < BEATS.again) return BREAK - (e - BEATS.later) / 1000;
    return SESSION - (e - BEATS.again) / 1000;
}

/** A looping (or one-shot) sprite strip of 64px frames, scaled to fill its box. */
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
    const { beat, since, settled } = useLaptopShow();
    const start = since - (settled ? BEATS.again : BEATS[beat]);
    const on = (b: Beat) => reached(beat, b);
    const motion = !settled;

    // The clock: fine-grained while it races, otherwise a few times a second.
    const [now, setNow] = useState(0);
    useEffect(() => {
        const tick = () => setNow(performance.now());
        tick();
        const id = window.setInterval(tick, beat === "race" ? 40 : 250);
        return () => window.clearInterval(id);
    }, [beat]);
    const seconds = Math.ceil(timeLeft(Math.max(0, now - start)));

    // Void's break: the shadow poof plays once, then it sits.
    const poofed = beat === "later" && now - since >= breakMs("void");

    // Scale the app's timer window (laid out at its real size) to its slot.
    const slotRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);
    useEffect(() => {
        const slot = slotRef.current;
        if (!slot) return;
        const fit = () => setScale(slot.offsetWidth / WIN_W);
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(slot);
        return () => ro.disconnect();
    }, []);

    const onBreak = on("later") && !on("again");
    const pose = onBreak ? (poofed || !motion ? "idle" : "break") : "focus";

    return (
        <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none select-none">
            {/* The timer window: the app's own, ticking */}
            <div
                ref={slotRef}
                className={`lp-piece [--r:1.435] [--x:0.78] [--y:0.05] [--w:0.25] lg:[--x:-0.34] lg:[--y:0.03] lg:[--w:0.27] rounded-[calc(var(--lw)*0.012)] shadow-[0_calc(var(--lw)*0.02)_calc(var(--lw)*0.04)_calc(var(--lw)*-0.012)_rgb(40_20_10/0.45)] ${on("timer") ? "is-on" : ""}`}
                style={{ aspectRatio: `${WIN_W} / ${WIN_H}` }}
            >
                <div className="absolute left-0 top-0 origin-top-left" style={{ width: WIN_W, height: WIN_H, transform: `scale(${scale})` }}>
                    <TimerWindow cat="void" seconds={seconds} fish={on("later") ? 3 : 2} animate={motion} playing={beat === "later" && !poofed && motion} />
                </div>
            </div>

            {/* Void: leaps out of the screen and lands on the desk */}
            <div className={`lp-piece lp-leap [--r:1] [--x:0.02] [--y:0.47] [--w:0.2] lg:[--x:1.01] lg:[--y:0.5] lg:[--w:0.2] aspect-square ${on("leap") ? "is-on" : ""}`}>
                {pose === "focus" && <Strip src="/sprites/void-body-focus-sheet.png" frames={5} ms={1500} play={motion} />}
                {pose === "break" && <Strip src="/sprites/void-body-break-sheet.png" frames={7} ms={breakMs("void")} once />}
                {pose === "idle" && <Strip src="/sprites/void-body-idle-sheet.png" frames={5} ms={750} play={motion} />}
            </div>

            {/* The session fish, lined up along the lid's top edge (the third fills in at the payoff) */}
            {[0, 1, 2, 3].map((i) => (
                <div
                    key={i}
                    className={`lp-piece [--r:1] [--y:-0.052] [--w:0.05] ${on("fish") ? "is-on" : ""}`}
                    style={{ "--x": 0.36 + i * 0.07, animationDelay: `${i * 150}ms` } as React.CSSProperties}
                >
                    <img
                        src={i < 2 || (i === 2 && on("later")) ? "/images/completed-black-fish.png" : "/app/icons/uncompleted-fish.png"}
                        alt=""
                        className={`block w-full h-auto [image-rendering:pixelated] ${i === 2 && on("later") && motion ? "lp-fish-fill" : ""}`}
                    />
                </div>
            ))}

            {/* Void's line at the break, in the app's bubble (its tail, on the left, points down at Void) */}
            <div
                className={`lp-bubble absolute @container left-[calc(var(--lw)*0.07)] top-[calc(var(--lw)*0.35)] w-[calc(var(--lw)*0.34)] lg:left-[calc(var(--lw)*1.06)] lg:top-[calc(var(--lw)*0.38)] aspect-[120/46] bg-[url(/app/speech-bubble.png)] bg-[length:100%_100%] [image-rendering:pixelated] ${onBreak ? "is-on" : ""}`}
            >
                <p className="h-full px-[7.5cqw] pt-[5.83cqw] pb-[15.83cqw] flex items-center justify-center text-center font-pixel text-[5.83cqw] leading-[8.33cqw] text-ink-strong [image-rendering:auto]">
                    Three cycles. One more descent, then long rest.
                </p>
            </div>

            {/* Today's focus total, at the payoff */}
            <div
                className={`lp-piece [--r:0.62] [--x:-0.04] [--y:-0.02] [--w:0.26] lg:[--x:1.04] lg:[--y:0.03] lg:[--w:0.26] rounded-[calc(var(--lw)*0.016)] bg-white shadow-[0_calc(var(--lw)*0.02)_calc(var(--lw)*0.04)_calc(var(--lw)*-0.012)_rgb(40_20_10/0.4)] ${on("later") ? "is-on" : ""}`}
                style={{ animationDelay: "500ms" }}
            >
              <div className="@container">
               <div className="px-[7cqw] py-[6cqw]">
                <span className="flex items-center gap-[3cqw] text-[6.5cqw] font-medium text-muted">
                    <img src="/app/icons/visual-hourglass.png" alt="" className="w-[9cqw] h-auto [image-rendering:pixelated]" />
                    Focus today
                </span>
                <span className="block mt-[2cqw] font-pixel text-[15cqw] leading-none text-ink-strong">2h 30m</span>
                <span className="mt-[5cqw] flex items-end gap-[2.5cqw] h-[14cqw]">
                    {[40, 65, 30, 80, 55, 70, 100].map((h, i) => (
                        <span key={i} className={`flex-1 rounded-t-[1.5cqw] ${i === 6 ? "bg-accent" : "bg-accent-highlight"}`} style={{ height: `${h}%` }} />
                    ))}
                </span>
               </div>
              </div>
            </div>
        </div>
    );
}
