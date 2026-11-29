"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The hero laptop's one-shot show, shared by the screen (laptop-desktop) and the
 * cat that leaps out of it (laptop-popouts).
 *
 * The hero starts it as the laptop lands on the desk (play), and re-arms it when
 * you scroll back up above the landing (reset), so it plays once per landing.
 * With reduced motion it jumps straight to the end (settle).
 *
 * Beats (ms after play):
 *    0  studying: a browser full of tabs, notes and the system's plain timer
 * 1500  the cursor heads for Pawse in the dock; the screen pushes in on the dock
 * 2300  it hovers: the icon grows and its name shows
 * 2900  click: the icon presses, a ring pulses out, it bounces
 * 3300  the view eases back out; Void leaps out of the icon onto the keyboard,
 *       and Pawse's small timer takes the plain timer's place
 * 4600  time-lapse through the session: the cursor races through the crowded
 *       tabs, finishing each task (reviewer, diagram, flashcards, lab report)
 *       and closing its tab; the checklist ticks off as it goes
 * 12000 done: one tab left (the submitted lab report), every item ticked, a
 *       fish earned, Void's break; it stays here
 *
 * Before it plays (idle) the screen shows the slow study: the page creeping
 * by and the cursor hopping between tabs it can't even read.
 */
export const BEATS = {
    study: 0,
    toDock: 1500,
    hover: 2300,
    open: 2900,
    leap: 3300,
    lapse: 4600,
    done: 12000,
} as const;

export type Beat = keyof typeof BEATS;
const ORDER = Object.keys(BEATS) as Beat[];
const LAST: Beat = ORDER[ORDER.length - 1];

type Mode = "idle" | "play" | "settled";
let mode: Mode = "idle";
let started = 0;
// When the show was last (re)armed: the plain timer counts down from here until Pawse opens.
let armedAt = 0;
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
        armedAt = performance.now();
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
export function useLaptopShow(): { beat: Beat; start: number; armed: number; settled: boolean } {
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

    return { ...state, armed: armedAt, settled: m === "settled" };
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

/**
 * Milliseconds into the show (−1 before it plays), refreshed often while the
 * time-lapse runs and a few times a second otherwise.
 */
export function useShowTime(): { beat: Beat; e: number; start: number; armed: number; settled: boolean } {
    const { beat, start, armed, settled } = useLaptopShow();
    const [now, setNow] = useState(0);
    // Often while the screen changes quickly (back to the reviewer, the time-lapse).
    const fast = beat === "leap" || beat === "lapse";
    useEffect(() => {
        const tick = () => setNow(performance.now());
        tick();
        const id = window.setInterval(tick, fast ? 40 : 250);
        return () => window.clearInterval(id);
    }, [fast, beat]);
    const e = beat === "study" && !settled ? -1 : Math.max(0, now - start);
    return { beat, e, start, armed, settled };
}

/** Progress (0–1) of `e` between two beats. */
export const between = (e: number, from: Beat, to: Beat) => Math.min(Math.max((e - BEATS[from]) / (BEATS[to] - BEATS[from]), 0), 1);
