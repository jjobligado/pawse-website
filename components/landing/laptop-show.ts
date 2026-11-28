"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The hero laptop's one-shot show, shared by the screen (laptop-desktop) and the
 * Pawse windows that pop out around the laptop (laptop-popouts).
 *
 * The hero starts it as the laptop lands on the desk (play), and re-arms it when
 * you scroll back up above the landing (reset), so it plays once per landing.
 * With reduced motion it jumps straight to the end (settle).
 *
 * Beats (ms after play):
 *    0  studying: a browser full of tabs, notes and a plain timer
 * 1600  the cursor heads for Pawse in the dock
 * 2400  click: Pawse opens and the desktop dims a little
 * 2700  the full timer window pops out and lands on the laptop's left edge
 * 3250  then the Timer Only window, on the right edge
 * 3800  then the Cat Only window, below it; they stay, the clocks ticking
 */
export const BEATS = {
    study: 0,
    toDock: 1600,
    open: 2400,
    full: 2700,
    timerOnly: 3250,
    catOnly: 3800,
} as const;

export type Beat = keyof typeof BEATS;
const ORDER = Object.keys(BEATS) as Beat[];
const LAST: Beat = ORDER[ORDER.length - 1];

type Mode = "idle" | "play" | "settled";
let mode: Mode = "idle";
let started = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const laptopShow = {
    play() {
        if (mode !== "idle") return;
        mode = "play";
        started = performance.now();
        emit();
    },
    reset() {
        if (mode !== "play") return;
        mode = "idle";
        emit();
    },
    settle() {
        if (mode === "settled") return;
        mode = "settled";
        started = performance.now() - BEATS[LAST];
        emit();
    },
};

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};
const getMode = () => mode;
const getServerMode = (): Mode => "idle";

/**
 * The current beat and when the show started (performance.now()). Each caller
 * keeps its own timers, all measured from the same start, so the screen and the
 * windows stay in step.
 */
export function useLaptopShow(): { beat: Beat; start: number; settled: boolean } {
    const m = useSyncExternalStore(subscribe, getMode, getServerMode);
    const [state, setState] = useState<{ beat: Beat; start: number }>({ beat: "study", start: 0 });

    useEffect(() => {
        // Every update comes from a timer (beats already passed fire at once).
        const timers: number[] = [];
        const at = (ms: number, beat: Beat) => timers.push(window.setTimeout(() => setState({ beat, start: started }), Math.max(0, ms)));
        if (m === "idle") at(0, "study");
        else if (m === "settled") at(0, LAST);
        else {
            const elapsed = performance.now() - started;
            let last: Beat = "study";
            for (const beat of ORDER) {
                if (BEATS[beat] <= elapsed) last = beat;
                else at(BEATS[beat] - elapsed, beat);
            }
            at(0, last);
        }
        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [m]);

    return { ...state, settled: m === "settled" };
}

/** True once the show has reached `beat`. */
export const reached = (now: Beat, beat: Beat) => ORDER.indexOf(now) >= ORDER.indexOf(beat);

/** Whole seconds since `since` (performance.now()), updated while `on`. */
export function useSeconds(since: number, on = true) {
    const [now, setNow] = useState(0);
    useEffect(() => {
        if (!on) return;
        const tick = () => setNow(Math.max(0, Math.floor((performance.now() - since) / 1000)));
        tick();
        const id = window.setInterval(tick, 250);
        return () => window.clearInterval(id);
    }, [since, on]);
    return now;
}

export const clock = (seconds: number) => {
    const s = Math.max(0, Math.round(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
