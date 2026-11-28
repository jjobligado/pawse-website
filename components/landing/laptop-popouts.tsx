"use client";

import { useEffect, useRef, useState } from "react";
import TimerWindow, { type TimerMode } from "@/components/app-ui/timer-window";
import { BEATS, reached, useLaptopShow, useSeconds, type Beat } from "./laptop-show";

/**
 * Pawse's windows popping out of the hero laptop once it lands (laptop-show), one
 * after another, and landing along the laptop's edges: the full timer window on
 * the left edge, Timer Only and Cat Only on the right. They're the app's own
 * windows (components/app-ui/timer-window) in its three modes, at one shared
 * scale, all showing the same session, which then keeps ticking.
 *
 * They sit over the laptop in their own layer (the screen clips its content),
 * placed in --lw (the laptop's width), so they land, lean in and scroll with it.
 * Each leaves from the screen's centre small and tilted, overshoots toward you,
 * then settles (.lp-piece in globals.css). --k is the app's scale: laptop widths
 * per app pixel. On narrower screens (below lg) the desk's ends are cropped in the
 * close-up, so the windows are smaller and sit further onto the lid.
 *
 * Decorative: the laptop screen's label describes the scene.
 */

const SIZE: Record<TimerMode, { w: number; h: number }> = {
    default: { w: 294, h: 422 },
    timer: { w: 224, h: 92 },
    cat: { w: 224, h: 232 },
};

const WINDOWS: { mode: TimerMode; beat: Beat; place: string }[] = [
    { mode: "default", beat: "full", place: "[--x:-0.07] [--y:0.08] lg:[--x:-0.2] lg:[--y:0.07]" },
    { mode: "timer", beat: "timerOnly", place: "[--x:0.84] [--y:0.05] lg:[--x:0.865] lg:[--y:0.06]" },
    { mode: "cat", beat: "catOnly", place: "[--x:0.86] [--y:0.17] lg:[--x:0.88] lg:[--y:0.2]" },
];

const SESSION = 50 * 60;

/** One app window, laid out at its real size and scaled to its slot. */
function AppWindow({ mode, seconds, on, animate }: { mode: TimerMode; seconds: number; on: boolean; animate: boolean }) {
    const { w, h } = SIZE[mode];
    const slotRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);
    useEffect(() => {
        const slot = slotRef.current;
        if (!slot) return;
        const ro = new ResizeObserver(() => setScale(slot.offsetWidth / w));
        ro.observe(slot);
        return () => ro.disconnect();
    }, [w]);

    return (
        <div
            ref={slotRef}
            className={`lp-piece rounded-[calc(var(--lw)*0.012)] shadow-[0_calc(var(--lw)*0.02)_calc(var(--lw)*0.045)_calc(var(--lw)*-0.012)_rgb(40_20_10/0.45)] ${on ? "is-on" : ""}`}
            style={{ "--w": `calc(${w} * var(--k))`, "--r": h / w, aspectRatio: `${w} / ${h}` } as React.CSSProperties}
        >
            <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
                <TimerWindow cat="void" seconds={seconds} fish={1} mode={mode} animate={animate} />
            </div>
        </div>
    );
}

export default function LaptopPopouts() {
    const { beat, start, settled } = useLaptopShow();
    const running = reached(beat, "full");
    const elapsed = useSeconds(start + BEATS.full, running);

    return (
        <div aria-hidden="true" className="absolute inset-0 z-30 pointer-events-none select-none [--k:0.00068] lg:[--k:0.00085]">
            {WINDOWS.map(({ mode, beat: at, place }) => (
                // The wrapper carries the window's placement (--x, --y) down to it.
                <div key={mode} className={`absolute inset-0 ${place}`}>
                    <AppWindow mode={mode} seconds={SESSION - (running ? elapsed : 0)} on={reached(beat, at)} animate={!settled} />
                </div>
            ))}
        </div>
    );
}
