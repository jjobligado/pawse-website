"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The hero laptop's show, shared by the screen (laptop-desktop), the cat that
 * leaps out of it (laptop-popouts), its Pause/Replay control and the hero (which
 * says when the laptop has landed and whether it is on screen).
 *
 * It runs on its own clock (vnow), which only ticks while the show can be seen:
 * - before it plays (idle), while the laptop is on screen: the slow-study loop;
 * - once it plays, while the laptop is landed AND on screen.
 * The visitor can also pause it (the control). Leaving the screen mid-show pauses
 * it; coming back resumes from the start of the step it was in (chapterStart), so
 * nothing is missed or caught half-way. Lifting the laptop off the desk (scrolling
 * back up) pauses it the same way: the state is kept for the visit, finished or
 * not, and Void hops back into Pawse's dock icon until the laptop lands again.
 * Replay starts it over. With reduced motion it is simply finished (settle).
 *
 * Beats (ms after play, on the show's clock):
 *    0  the laptop touches down (the dust puffs): the pointer heads straight for
 *       Pawse in the dock; the screen pushes in on the dock
 *  650  it hovers: the icon grows and its name rises with it
 * 1050  click: the icon presses and hops three times, flinging out Void, Ginger
 *       and Tux, one per hop, through the glass onto their spots (laptop-popouts:
 *       Void onto the keyboard, the other two onto the desk)
 * 1450  the view eases back out and Pawse's small timer takes the plain timer's place
 * 3400  time-lapse through the session: the pointer races through the crowded
 *       tabs, finishing each task and closing its tab; the checklist ticks off;
 *       after Submit, Pawse's timer counts its last seconds down
 * 12000 done: Pawse's timer reads 00:00 and its notification slides in (only if
 *       the visitor watched it get there); a fish earned, the cats' breaks, then
 *       the break timer; it stays here
 */
export const BEATS = {
    study: 0,
    toDock: 0,
    hover: 650,
    open: 1050,
    leap: 1450,
    lapse: 3400,
    done: 12000,
} as const;

export type Beat = keyof typeof BEATS;
const ORDER = Object.keys(BEATS) as Beat[];
const LAST: Beat = ORDER[ORDER.length - 1];

type Mode = "idle" | "play" | "settled";

/* The store */
let mode: Mode = "idle";
// The show's clock: `base` ms, plus the time since `since` (performance.now()) while running.
let base = 0;
let since: number | null = null;
// The clock's reading when the show started playing.
let playAt = 0;
// What the hero and the visitor say.
let visible = false;
let landed = false;
let userPaused = false;
// Whether the laptop was out of sight (scrolled away or lifted) while stopped: only
// then does resuming step back (after the visitor's own Pause, it carries on).
let wasAway = false;
// Bumped on every change, so hooks re-read.
let version = 0;
// Where the time-lapse's steps start (ms into it), set by the script (laptop-script).
let lapseChapters: number[] = [0];

const listeners = new Set<() => void>();

/** The show's clock now (ms). */
export const vnow = () => base + (since === null ? 0 : performance.now() - since);

/** Where to resume from, `e` ms into the show: the start of the step it was in (after the end, where it was). */
function chapterStart(e: number) {
    if (e >= BEATS.done) return e;
    if (e >= BEATS.lapse) {
        const lt = e - BEATS.lapse;
        return BEATS.lapse + Math.max(...lapseChapters.filter((c) => c <= lt));
    }
    if (e >= BEATS.leap) return BEATS.leap;
    if (e >= BEATS.toDock) return BEATS.toDock;
    return 0;
}

/** Start or stop the clock to match what can be seen; on resuming mid-show, step back to the step's start. */
function update() {
    const away = !visible || (mode === "play" && !landed);
    const run = mode !== "settled" && !userPaused && !away;
    if (run && since === null) {
        if (mode === "play" && wasAway) base = playAt + chapterStart(base - playAt);
        wasAway = false;
        since = performance.now();
    } else if (!run && since !== null) {
        base = vnow();
        since = null;
    }
    if (!run && away) wasAway = true;
    version++;
    listeners.forEach((l) => l());
}

export const laptopShow = {
    /** The laptop has landed (and the dust has settled): play the show the first time, resume it after. */
    land() {
        landed = true;
        if (mode === "idle") {
            mode = "play";
            playAt = vnow();
        }
        update();
    },
    /** The laptop is lifting off the desk (scrolling back up): pause, keeping the state. */
    lift() {
        if (!landed) return;
        landed = false;
        // Lifted before Pawse has opened (the screen still pushed in on the dock):
        // back to before it played, so the screen isn't left frozen zoomed in;
        // landing again plays it from the touch-down.
        if (mode === "play" && vnow() - playAt < BEATS.leap) {
            mode = "idle";
            playAt = 0;
            wasAway = false;
        }
        update();
    },
    /** Whether enough of the laptop is on screen to watch. */
    setVisible(v: boolean) {
        if (visible === v) return;
        visible = v;
        update();
    },
    /** The visitor's Pause / Play. */
    togglePause() {
        userPaused = !userPaused;
        update();
    },
    /** Start over from the slow study (the visitor's Replay). */
    replay() {
        if (mode === "settled") return;
        mode = landed ? "play" : "idle";
        base = 0;
        playAt = 0;
        since = null;
        userPaused = false;
        wasAway = false;
        update();
    },
    /** Reduced motion: finished and still. */
    settle() {
        mode = "settled";
        since = null;
        update();
    },
    /** The time-lapse's step starts (ms into it), for resuming. */
    setLapseChapters(chapters: number[]) {
        lapseChapters = [0, ...chapters];
    },
};

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};
const getVersion = () => version;
const getServerVersion = () => 0;

/** A snapshot of the show: its mode, where the clock is, and what the hero and visitor have said. */
export type ShowState = {
    mode: Mode;
    /** The show's clock when it started playing. */
    playAt: number;
    running: boolean;
    landed: boolean;
    /** Enough of the laptop is on screen to watch. */
    visible: boolean;
    userPaused: boolean;
    settled: boolean;
};

const snapshot = (): ShowState => ({ mode, playAt, running: since !== null, landed, visible, userPaused, settled: mode === "settled" });
const SERVER: ShowState = { mode: "idle", playAt: 0, running: false, landed: false, visible: false, userPaused: false, settled: false };

/** Milliseconds into the show at clock reading `v` (−1 before it plays). */
const showMs = (v: number) => (mode === "settled" ? BEATS[LAST] : mode === "play" ? v - playAt : -1);

/**
 * The current beat, the show's state, and ms into the show (e; −1 before it
 * plays), refreshed often while things change quickly and a few times a second
 * otherwise. Beats fire on time from timers; nothing ticks while paused.
 */
export function useShowTime(): { beat: Beat; e: number; show: ShowState } {
    const v = useSyncExternalStore(subscribe, getVersion, getServerVersion);
    // (Before anything changes, the server's view, so hydration matches.)
    const show = v === 0 ? SERVER : snapshot();
    const [state, setState] = useState<{ beat: Beat; e: number }>({ beat: "study", e: -1 });

    // Beats: from timers, so each lands on time.
    useEffect(() => {
        const timers: number[] = [];
        const e0 = showMs(vnow());
        const at = (ms: number, beat: Beat) => timers.push(window.setTimeout(() => setState((s) => ({ ...s, beat })), Math.max(0, ms)));
        let last: Beat = "study";
        for (const beat of ORDER) {
            if (e0 >= 0 && BEATS[beat] <= e0) last = beat;
            else if (e0 >= 0 && since !== null) at(BEATS[beat] - e0, beat);
        }
        timers.push(window.setTimeout(() => setState({ beat: last, e: e0 }), 0));
        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [v]);

    // e: ticks while running, quickly while the screen changes quickly.
    const fast = state.beat === "leap" || state.beat === "lapse";
    useEffect(() => {
        if (since === null) return;
        const id = window.setInterval(() => setState((s) => ({ ...s, e: showMs(vnow()) })), fast ? 40 : 250);
        return () => window.clearInterval(id);
    }, [v, fast]);

    return { beat: state.beat, e: state.e, show };
}

/** True once the show has reached `beat`. */
export const reached = (now: Beat, beat: Beat) => ORDER.indexOf(now) >= ORDER.indexOf(beat);

export const clock = (seconds: number) => {
    const s = Math.max(0, Math.round(seconds));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** Progress (0–1) of `e` between two beats. */
export const between = (e: number, from: Beat, to: Beat) => Math.min(Math.max((e - BEATS[from]) / (BEATS[to] - BEATS[from]), 0), 1);
