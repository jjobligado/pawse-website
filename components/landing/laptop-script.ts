/**
 * The hero laptop screen's script: where the pointer goes, when it clicks, and
 * what each click does, on one clock, so the pointer and the screen never drift
 * apart.
 *
 * The pointer is a list of stops. It leaves for each stop `move` ms before the
 * stop's time `at`, glides there (eased), and arrives exactly at `at`; a stop can
 * press there (a short click). Everything a click causes (a tab opening or
 * closing, a card flipping, the assignment sending) happens CLICK_TO_EFFECT ms
 * after that press, so effects always follow the pointer, never lead it.
 *
 * Two timelines:
 * - idle: before Pawse, looping every IDLE_CYCLE ms of the show's clock (laptop-show's
 *   vnow). Studying slowly: reading, wandering up to tabs, clicking off to the
 *   video, eyeing what's up next, clicking back. It carries on into the show's
 *   first beat, until the pointer heads for the dock.
 * - the show: ms since it started playing (laptop-show's BEATS). The pointer goes
 *   for Pawse in the dock, then (back on the reviewer) races through the time-lapse.
 *
 * Positions are in the screen's cqw (100 × 62.5).
 */

import { BEATS, laptopShow } from "./laptop-show";

export type Kind = "pdf" | "slides" | "video" | "doc" | "search" | "mail" | "cards" | "lms";
export type Look = "arrow" | "hand" | "text";

/** A click's effect lands this long after the press. */
export const CLICK_TO_EFFECT = 70;
/** How long a press lasts (the pointer dips). */
const PRESS_MS = 160;

/* ------------------------------------------------------------------ */
/* Layout (cqw), for the pointer to aim at                             */
/* ------------------------------------------------------------------ */

/*
 * The browser's box is at (2.2, 4.4): a 4.2-high toolbar, then the tab bar (2.8
 * high), then the page from PAGE_Y. Tabs share the tab bar equally, up to TAB_MAX
 * each; a tab's close button is at its left end, as in Safari.
 */
export const BROWSER_X = 2.2;
export const TAB_X = 2.7;
export const TAB_ROOM = 62;
const TAB_MAX = 20;
const TAB_Y = 10;
const PAGE_Y = 11.4;
export const tabWidth = (open: number) => Math.min(TAB_ROOM / Math.max(open, 1), TAB_MAX);
/** A point on the page, in screen cqw. */
const onPage = (x: number, y: number) => ({ x: BROWSER_X + x, y: PAGE_Y + y });

/*
 * The dock, centred: 7 apps, a divider, Pawse, a divider, the Trash (icons 4.4
 * wide, 1 apart, 0.8 padding; 51.5 in all). Pawse's centre is where the pointer
 * clicks, the push-in's origin and where Void leaps from (laptop-popouts --ox).
 */
const AT_PAWSE = { x: 66.2, y: 58.5 };
const READING = { x: 33, y: 33 };

// Hit targets on the pages (keep in step with each page's layout in laptop-desktop).
const AT_UP_NEXT = onPage(45, 19.6);
const AT_TYPING = onPage(31, 21);
const AT_CARD = onPage(31.5, 21.5);
const AT_KNOW = onPage(41, 31.2);
const AT_SUBMIT = onPage(21, 31.3);

/* ------------------------------------------------------------------ */
/* The tabs and the time-lapse                                         */
/* ------------------------------------------------------------------ */

/** The time-lapse's moments (ms into it). */
export const LAPSE = {
    /** The reviewer's pages race by. */
    reviewer: [0, 1150] as const,
    /** The summary types itself (the pointer hides, as on a Mac while typing). */
    typing: [2150, 3200] as const,
    /**
     * The flashcards: click the card (it flips), click Know (the next card), three
     * times. Each click gets its press and its effect before the pointer moves on.
     */
    cards: [4150, 4490, 4830, 5170, 5510, 5850],
    /** Submit is pressed. */
    submit: 6850,
    /** After Submit, Pawse's timer stops racing and counts its last seconds down to 00:00 (the done beat). */
    countdown: 7150,
    /** The whole time-lapse; the show's done beat follows it (BEATS.done = BEATS.lapse + length). */
    length: 8600,
};

/**
 * The browser's tabs, left to right. `close` is when the time-lapse presses the
 * tab's close button (ms into it); the tab goes CLICK_TO_EFFECT later. They close
 * from the left, so the open tab is always the leftmost: closing it opens its
 * neighbour, as a browser does, and the next close button slides under the pointer.
 */
export const TABS: { title: string; host: string; icon: Kind; close: number }[] = [
    { title: "PSYC 101 Reviewer – Unit 3.pdf", host: "lms.university.edu", icon: "pdf", close: 1330 },
    { title: "Lecture 6: Memory & Learning", host: "slides.example.com", icon: "slides", close: 1530 },
    { title: "How Memory Works (in 5 Minutes)", host: "video.example.com", icon: "video", close: 1730 },
    { title: "Summary: Why Breaks Help Memory", host: "docs.example.com", icon: "doc", close: 3450 },
    { title: "spacing effect – Search", host: "search.example.com", icon: "search", close: 3650 },
    { title: "Inbox (12)", host: "mail.university.edu", icon: "mail", close: 3850 },
    { title: "Flashcards · PSYC 101", host: "cards.example.com", icon: "cards", close: 6300 },
    { title: "Past Exam 2025.pdf", host: "lms.university.edu", icon: "pdf", close: 6500 },
    { title: "Assignment 3 – Submit", host: "lms.university.edu", icon: "lms", close: Infinity },
];
const VIDEO_TAB = 2;
/** When a tab is gone (ms into the time-lapse). */
export const closedAt = (i: number) => TABS[i].close + CLICK_TO_EFFECT;
export const SENT_AT = LAPSE.submit + CLICK_TO_EFFECT;

// Resuming mid-time-lapse goes back to the start of the task it was on: the
// summary, the flashcards, the assignment (each opens as the tab before it closes).
laptopShow.setLapseChapters([closedAt(2), closedAt(5), closedAt(7)]);

/** The flashcards after `lt` ms of the time-lapse: how many clicks have landed (0–6). */
export const cardClicks = (lt: number) => LAPSE.cards.filter((t) => lt >= t + CLICK_TO_EFFECT).length;

/** The tab's centre in the full tab bar (all tabs open). */
const tabCentre = (i: number) => ({ x: TAB_X + (i + 0.5) * tabWidth(TABS.length), y: TAB_Y });
/** The leftmost tab's close button. */
const CLOSE = { x: TAB_X + 1.05, y: TAB_Y };

/* ------------------------------------------------------------------ */
/* Stops and walking them                                              */
/* ------------------------------------------------------------------ */

type Stop = {
    /** Arrives here at this time. */
    at: number;
    /** Leaves the previous stop this long before (0: already here). */
    move: number;
    x: number;
    y: number;
    /** The pointer's look on arrival (it is an arrow on the way, unless both ends share a look). */
    look?: Look;
    /** Clicks on arrival (the next stop must not leave before the press is over: PRESS_MS). */
    press?: boolean;
    /** Hidden from arrival (typing). */
    hide?: boolean;
    /** Hovers this tab while here (idle). */
    hover?: number;
    /** Opens this tab, CLICK_TO_EFFECT after the press (idle). */
    open?: number;
};

export type PointerState = { x: number; y: number; look: Look; press: number; hidden: boolean };

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/** Where the pointer is at `t` on a path, starting from `from` (or the first stop). */
function walk(path: Stop[], t: number, from?: PointerState): PointerState {
    let prev: PointerState = from ?? { x: path[0].x, y: path[0].y, look: path[0].look ?? "arrow", press: 0, hidden: false };
    let prevAt = -Infinity;
    let prevPress = false;
    for (const s of path) {
        const leave = s.at - s.move;
        if (t < leave) break;
        const look = s.look ?? "arrow";
        if (t < s.at) {
            const u = ease((t - leave) / s.move);
            return { x: prev.x + (s.x - prev.x) * u, y: prev.y + (s.y - prev.y) * u, look: prev.look === look ? look : "arrow", press: 0, hidden: false };
        }
        prev = { x: s.x, y: s.y, look, press: 0, hidden: !!s.hide };
        prevAt = s.at;
        prevPress = !!s.press;
    }
    const since = t - prevAt;
    return { ...prev, press: prevPress && since < PRESS_MS ? Math.sin((Math.PI * since) / PRESS_MS) : 0 };
}

/* ------------------------------------------------------------------ */
/* Idle: before Pawse                                                  */
/* ------------------------------------------------------------------ */

export const IDLE_CYCLE = 12000;

const IDLE: Stop[] = [
    { at: 0, move: 0, x: 33, y: 31 },
    { at: 1000, move: 900, x: 34.5, y: 32.5 },
    { at: 2000, move: 900, x: 35.5, y: 33.5 },
    { at: 3000, move: 800, ...tabCentre(4), hover: 4 },
    { at: 4000, move: 600, ...tabCentre(6), hover: 6 },
    { at: 5000, move: 600, ...tabCentre(VIDEO_TAB), hover: VIDEO_TAB, press: true, open: VIDEO_TAB },
    { at: 6200, move: 700, x: 30, y: 26 },
    { at: 7400, move: 800, ...AT_UP_NEXT, look: "hand" },
    { at: 8800, move: 800, ...tabCentre(0), hover: 0, press: true, open: 0 },
    { at: 9900, move: 800, x: 32, y: 30 },
    { at: 11000, move: 900, x: 34, y: 31 },
    { at: IDLE_CYCLE, move: 900, x: 33, y: 31 },
];

/** Before Pawse, `t` ms after arming: the tab showing, the tab hovered (only while the pointer rests on it). */
export function idleScene(t: number): { show: number; hover?: number } {
    const c = ((t % IDLE_CYCLE) + IDLE_CYCLE) % IDLE_CYCLE;
    let show = 0;
    let hover: number | undefined;
    for (let i = 0; i < IDLE.length; i++) {
        const s = IDLE[i];
        if (c < s.at) break;
        if (s.open !== undefined && c >= s.at + CLICK_TO_EFFECT) show = s.open;
        const next = IDLE[i + 1];
        hover = s.hover !== undefined && (!next || c < next.at - next.move) ? s.hover : undefined;
    }
    return { show, hover };
}

const idlePointer = (t: number) => walk(IDLE, ((t % IDLE_CYCLE) + IDLE_CYCLE) % IDLE_CYCLE);

/* ------------------------------------------------------------------ */
/* The show                                                            */
/* ------------------------------------------------------------------ */

/** After Pawse opens, if the video was showing, the pointer clicks back to the reviewer at this time (show ms). */
const BACK_TO_REVIEWER = BEATS.leap + 500;

/** The lapse's stops, in show ms. */
const LAPSE_STOPS: Stop[] = (() => {
    const L = BEATS.lapse;
    const s: Stop[] = [{ at: L + 500, move: 400, x: READING.x + 1.5, y: READING.y + 1.5 }];
    const close = (i: number, move: number) => s.push({ at: L + TABS[i].close, move, ...CLOSE, press: true });
    // The reviewer, then the lecture and the video it needed.
    close(0, 250);
    close(1, 0);
    close(2, 0);
    // The summary: an I-beam in the page, hidden while it types, then back to close it.
    s.push({ at: L + LAPSE.typing[0] - 100, move: 220, ...AT_TYPING, look: "text" });
    s.push({ at: L + LAPSE.typing[0], move: 0, ...AT_TYPING, look: "text", hide: true });
    close(3, 250);
    close(4, 0);
    close(5, 0);
    // The flashcards: the card (flip), then Know (next), four times.
    LAPSE.cards.forEach((t, k) => s.push({ at: L + t, move: k === 0 ? 230 : 160, ...(k % 2 ? AT_KNOW : AT_CARD), look: "hand", press: true }));
    close(6, 250);
    close(7, 0);
    // The assignment: Submit.
    s.push({ at: L + LAPSE.submit, move: 250, ...AT_SUBMIT, look: "hand", press: true });
    return s;
})();

/** The show's path from the moment the pointer heads for the dock, given where the idle wander left off. */
function showPath(fromVideo: boolean): Stop[] {
    const path: Stop[] = [
        { at: BEATS.hover, move: BEATS.hover - BEATS.toDock, ...AT_PAWSE },
        { at: BEATS.open, move: 0, ...AT_PAWSE, press: true },
    ];
    if (fromVideo) path.push({ at: BACK_TO_REVIEWER, move: 500, ...tabCentre(0), press: true }, { at: BEATS.lapse, move: 600, ...READING });
    else path.push({ at: BEATS.lapse, move: 900, ...READING });
    return [...path, ...LAPSE_STOPS];
}

/** The idle clock's reading when the pointer heads for the dock (the show started playing at `playAt`). */
export const frozenIdle = (playAt: number) => playAt + BEATS.toDock;

/** The tab showing between the dock click and the time-lapse (show ms `e`). */
export function preLapseShow(e: number, playAt: number): number {
    const was = idleScene(frozenIdle(playAt)).show;
    return was !== 0 && e < BACK_TO_REVIEWER + CLICK_TO_EFFECT ? was : 0;
}

/**
 * The pointer at clock reading `v` (laptop-show's vnow), given when the show
 * started playing (null: not yet): idle until it heads for the dock, then the
 * show's path (from where idle left it).
 */
export function pointerAt(v: number, playAt: number | null): PointerState {
    if (playAt === null || v - playAt < BEATS.toDock) return idlePointer(v);
    const t0 = frozenIdle(playAt);
    const from = idlePointer(t0);
    return walk(showPath(idleScene(t0).show !== 0), v - playAt, { ...from, press: 0, hidden: false });
}

/** In development: the done beat must follow the time-lapse. */
if (process.env.NODE_ENV !== "production" && BEATS.done !== BEATS.lapse + LAPSE.length) console.warn("laptop-script: BEATS.done should be BEATS.lapse + LAPSE.length");

/** In development: warn if a stop leaves before the previous click's press is over (the click would barely show). */
if (process.env.NODE_ENV !== "production") {
    for (const [name, path] of [
        ["idle", IDLE],
        ["show", showPath(true)],
    ] as const) {
        path.forEach((s, i) => {
            const next = path[i + 1];
            if (s.press && next && next.at - next.move < s.at + PRESS_MS) console.warn(`laptop-script: ${name} stop ${i} is left before its click finishes`);
        });
    }
}
