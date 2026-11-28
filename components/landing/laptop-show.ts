"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The hero laptop's one-shot show, shared by the screen (laptop-desktop) and the
 * pieces that pop out around the laptop (laptop-popouts).
 *
 * The hero starts it when the laptop lands on the desk (play), and re-arms it when
 * you scroll back up above the landing (reset), so it plays once per landing.
 * With reduced motion it jumps straight to the settled end state (settle).
 *
 * Beats (ms after play):
 *    0  studying: tabs, notes and a plain timer
 *  500  the plain timer rings; the cursor heads for it
 * 1700  snoozed
 * 2200  the cursor heads for Pawse in the dock
 * 3000  click: Pawse opens and the study tabs dim a little
 * 3300  the timer window pops out of the screen
 * 3800  Void leaps out onto the desk
 * 4900  the session fish line up on the lid
 * 8800  time races to the end of the session
 * 9800  the payoff: a fish fills in, Void's break, its line, today's focus total
 * 15500 a new session starts; it stays like this (clock ticking, Void reading)
 */
export const BEATS = {
    study: 0,
    ring: 500,
    snoozed: 1700,
    toDock: 2200,
    open: 3000,
    timer: 3300,
    leap: 3800,
    fish: 4900,
    race: 8800,
    later: 9800,
    again: 15500,
} as const;

export type Beat = keyof typeof BEATS;
const ORDER = Object.keys(BEATS) as Beat[];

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
 * The current beat, and when it began (performance.now()). Each caller keeps its
 * own timers, all measured from the same start, so the screen and the pop-outs
 * stay in step.
 */
export function useLaptopShow(): { beat: Beat; since: number; settled: boolean } {
    const m = useSyncExternalStore(subscribe, getMode, getServerMode);
    const [state, setState] = useState<{ beat: Beat; since: number }>({ beat: "study", since: 0 });

    useEffect(() => {
        // Every update comes from a timer (the beats already passed, at once).
        const timers: number[] = [];
        const at = (ms: number, beat: Beat, since: () => number) => timers.push(window.setTimeout(() => setState({ beat, since: since() }), Math.max(0, ms)));
        if (m === "idle") at(0, "study", () => performance.now());
        else if (m === "settled") at(0, "again", () => performance.now());
        else {
            const elapsed = performance.now() - started;
            let last: Beat = "study";
            for (const beat of ORDER) {
                if (BEATS[beat] <= elapsed) last = beat;
                else at(BEATS[beat] - elapsed, beat, () => started + BEATS[beat]);
            }
            at(0, last, () => started + BEATS[last]);
        }
        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [m]);

    return { ...state, settled: m === "settled" };
}

/** True once the show has reached `beat`. */
export const reached = (now: Beat, beat: Beat) => ORDER.indexOf(now) >= ORDER.indexOf(beat);

/** A clock: whole seconds since `since`, updated every second while `on`. */
export function useSeconds(since: number, on = true) {
    const [now, setNow] = useState(0);
    useEffect(() => {
        if (!on) return;
        const tick = () => setNow(Math.floor((performance.now() - since) / 1000));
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
