"use client";

/* eslint-disable @next/next/no-img-element -- a pixel sprite frame, scaled with sharp pixels */

import { memo, useEffect, useRef, useState } from "react";
import { BEATS, between, clock, reached, useShowTime, vnow, type Beat } from "./laptop-show";
import {
    BROWSER_X,
    LAPSE,
    SENT_AT,
    TAB_ROOM,
    TAB_X,
    TABS,
    cardClicks,
    closedAt,
    frozenIdle,
    idleScene,
    pointerAt,
    preLapseShow,
    tabWidth,
    type Kind,
    type Look,
} from "./laptop-script";
import ScaledTimer from "./scaled-timer";

/**
 * What's on the visitor's laptop in the hero: a Mac-like desktop mid-study, told
 * as before / after. The topic (how memory works) is one anyone can follow.
 *
 * Before (the plain Clock timer): a Safari-style browser so crowded with tabs that
 * their names don't fit, a reviewer PDF creeping by, the pointer wandering off to
 * a video and its "Up next" list, a Notes checklist with only two items done.
 *
 * Then the pointer opens Pawse from the dock (laptop-show): the screen pushes in
 * on the dock, the icon grows, presses and hops, flinging out Void, Ginger and Tux
 * (laptop-popouts), Pawse's small timer takes the Clock timer's place and the menu
 * bar names Pawse.
 *
 * After (Pawse): the session plays as a time-lapse. The pointer races through the
 * tabs one task at a time (the reviewer's pages fly by, a summary types itself,
 * flashcards flip, the assignment is submitted, with confetti), closing each finished task's tab
 * and the tabs it needed as Notes ticks it off, until one tab is left: the
 * submitted assignment.
 *
 * The pointer, its clicks and what they cause follow one script (laptop-script),
 * so they never drift apart. Real apps' layouts, never their names or marks. Sized in container-query units
 * (cqw) of the screen (100 × 62.5), so it scales like a screenshot. Everything is
 * worked out from the show's clock (e), so a reduced-motion visitor (settled) sees
 * the finished screen. Exposed to assistive tech as one labelled image.
 *
 * The screen is its own stacking group (isolate): the windows' z-indexes (dock,
 * menu bar, notification) only order things inside the screen, so the cats on
 * the keyboard deck always draw in front of all of it.
 */

// The Notes checklist: the first two are done already; the rest tick off as each task finishes (ms into the time-lapse).
const CHECKLIST: { item: string; at: number }[] = [
    { item: "Lecture 6 notes", at: -1 },
    { item: "Watch the memory video", at: -1 },
    { item: "Finish the Unit 3 reviewer", at: closedAt(0) },
    { item: "Write the 1-page summary", at: closedAt(3) },
    { item: "Flashcards, round 2", at: closedAt(6) },
    { item: "Submit Assignment 3", at: SENT_AT },
];

/** The Clock timer before Pawse: where it started, and its length (for the ring). */
const PLAIN_FROM = 24 * 60 + 38;
const PLAIN_LENGTH = 25 * 60;

const SESSION = 50 * 60;
const BREAK = 10 * 60;

/** The last seconds Pawse's timer counts down (readably) once the work is done. */
const FINAL_SECONDS = 10;
/** How long it holds at 00:00 (its notification sliding in) before the break starts. */
const ZERO_HOLD = 1800;

/**
 * Seconds left on Pawse's clock, `e` ms into the show: real time until the
 * time-lapse, racing through it to FINAL_SECONDS left as the work finishes, then
 * counting those down to exactly 00:00 at the done beat, holding there, then the break.
 */
function pawseLeft(e: number) {
    const raced = SESSION - (BEATS.lapse - BEATS.leap) / 1000;
    if (e < BEATS.lapse) return SESSION - Math.max(0, e - BEATS.leap) / 1000;
    const lt = e - BEATS.lapse;
    if (lt < LAPSE.countdown) return FINAL_SECONDS + (raced - FINAL_SECONDS) * (1 - lt / LAPSE.countdown);
    if (e < BEATS.done) return FINAL_SECONDS * (1 - (lt - LAPSE.countdown) / (LAPSE.length - LAPSE.countdown));
    if (e < BEATS.done + ZERO_HOLD) return 0;
    return BREAK - (e - BEATS.done - ZERO_HOLD) / 1000;
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const span = (t: number, [from, to]: readonly [number, number]) => clamp01((t - from) / (to - from));

const TRAFFIC = ["#FF5F57", "#FEBC2E", "#28C840"];

function Lights({ size = 1.05 }: { size?: number }) {
    return (
        <span className="flex shrink-0" style={{ gap: `${size * 0.7}cqw` }}>
            {TRAFFIC.map((c) => (
                <span key={c} className="rounded-full shadow-[inset_0_0_0_0.08cqw_rgb(0_0_0/0.12)]" style={{ width: `${size}cqw`, height: `${size}cqw`, background: c }} />
            ))}
        </span>
    );
}

/** Site icons: generic, coloured by kind (no real marks). */
function Favicon({ kind, size = 1.3 }: { kind: Kind; size?: number }) {
    const base = "shrink-0 rounded-[0.25cqw] flex items-center justify-center text-white font-bold leading-none";
    const style = { width: `${size}cqw`, height: `${size}cqw`, fontSize: `${size * 0.46}cqw` };
    switch (kind) {
        case "pdf":
            return <span className={`${base} bg-[#E5483B]`} style={style}>PDF</span>;
        case "slides":
            return <span className={`${base} bg-[#F4B400]`} style={style}><span className="w-[55%] h-[38%] rounded-[0.08cqw] bg-white" /></span>;
        case "doc":
            return <span className={`${base} bg-[#3B7BE8]`} style={style}><span className="w-[50%] h-[60%] bg-[repeating-linear-gradient(180deg,#fff_0_0.12cqw,transparent_0.12cqw_0.28cqw)]" /></span>;
        case "search":
            return (
                <span className={`${base} bg-white shadow-[inset_0_0_0_0.08cqw_#C9CDD2]`} style={style}>
                    <span className="w-[45%] h-[45%] rounded-full border-[0.15cqw] border-[#3B82F6]" />
                </span>
            );
        case "mail":
            return <span className={`${base} bg-[#2F80ED]`} style={style}><span className="w-[62%] h-[44%] border-[0.12cqw] border-white rounded-[0.08cqw] bg-[linear-gradient(155deg,transparent_45%,#fff_45%_55%,transparent_55%),linear-gradient(25deg,transparent_45%,#fff_45%_55%,transparent_55%)]" /></span>;
        case "cards":
            return <span className={`${base} bg-[#7B61FF]`} style={style}><span className="w-[42%] h-[58%] rounded-[0.1cqw] bg-white" /></span>;
        case "lms":
            return <span className={`${base} bg-[#23395B]`} style={style}>U</span>;
        default:
            // A video site: a play mark on a plum tile.
            return (
                <span className={`${base} bg-[#6D4AFF]`} style={style}>
                    <span className="w-0 h-0 border-y-[0.28cqw] border-y-transparent border-l-[0.46cqw] border-l-white ml-[0.1cqw]" />
                </span>
            );
    }
}

/** A small line icon in a toolbar (paths on a 16 × 16 grid). */
function Icon({ d, size = 1.35, color = "currentColor" }: { d: string; size?: number; color?: string }) {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="shrink-0" style={{ width: `${size}cqw`, height: `${size}cqw` }}>
            <path d={d} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const ICON = {
    sidebar: "M2 3h12v10H2zM6 3v10",
    back: "M10 3 5 8l5 5",
    forward: "M6 3l5 5-5 5",
    share: "M8 10V2M5 5l3-3 3 3M3 8v6h10V8",
    plus: "M8 3v10M3 8h10",
    tabs: "M2 5h9v8H2zM5 2h9v8",
    reload: "M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3",
    lock: "M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2",
    list: "M5 4h9M5 8h9M5 12h9M2 4h.5M2 8h.5M2 12h.5",
    grid: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z",
    trash: "M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5",
    check: "M2.5 2.5h11v11h-11zM5 8l2 2 4-4",
    table: "M2 3h12v10H2zM2 7h12M6 3v10M10 3v10",
    clip: "M11 5.5 6.5 10a1.5 1.5 0 0 1-2.1-2.1L9.5 2.8a2.6 2.6 0 0 1 3.7 3.7L7.6 12",
    compose: "M8 2.5H3v10.5h10.5V8M7 9l.5-2.2 5-5L14.2 3.5l-5 5z",
    search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM10.6 10.6 14 14",
    menu: "M2 4h12M2 8h12M2 12h12",
    bell: "M4 11V7a4 4 0 0 1 8 0v4l1.2 1.5H2.8zM6.5 14h3",
    home: "M2.5 7.5 8 3l5.5 4.5V13h-11z",
    book: "M2.5 3h4.5a1 1 0 0 1 1 1v9a1.5 1.5 0 0 0-1.5-1.5h-4zM13.5 3H9a1 1 0 0 0-1 1v9a1.5 1.5 0 0 1 1.5-1.5h4z",
    pen: "M3 13l1-3.5L11 2.5l2.5 2.5-7 7zM9.5 4l2.5 2.5",
    chart: "M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5",
    people: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 14a4.5 4.5 0 0 1 9 0M11 3a2.2 2.2 0 0 1 0 4.3M12.5 9.5a3.7 3.7 0 0 1 2.2 3.5",
    upload: "M8 11V3M5 6l3-3 3 3M2.5 11v2.5h11V11",
    thumbsUp: "M5 7v7H2.5V7zM5 7l2.5-5c1 0 1.7.8 1.5 1.8L8.6 6H13a1.3 1.3 0 0 1 1.3 1.5l-.9 5.3a1.5 1.5 0 0 1-1.5 1.2H5",
};

/** Dock icons, drawn (generic apps, no brands). */
function DockIcon({ app }: { app: "files" | "browser" | "notes" | "calendar" | "music" | "clock" | "settings" }) {
    const box = "relative block w-[4.4cqw] h-[4.4cqw] shrink-0 rounded-[1.05cqw] overflow-hidden shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.18)]";
    switch (app) {
        case "files":
            return (
                <span className={`${box} bg-[linear-gradient(180deg,#6CC3FF,#1C8FF0)]`}>
                    <span className="absolute left-[18%] top-[30%] w-[30%] h-[14%] rounded-t-[0.3cqw] bg-[#BFE5FF]" />
                    <span className="absolute left-[18%] right-[18%] top-[40%] bottom-[22%] rounded-[0.3cqw] bg-[linear-gradient(180deg,#E6F5FF,#A9DBFF)]" />
                </span>
            );
        case "browser":
            return (
                <span className={`${box} bg-white`}>
                    <span className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,#5DD0FF,#1673E6)]" />
                    <span className="absolute left-1/2 top-1/2 w-[14%] h-[62%] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[linear-gradient(180deg,#FF4D4D_50%,#FFFFFF_50%)] [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]" />
                </span>
            );
        case "notes":
            return (
                <span className={`${box} bg-[#FFFDF2]`}>
                    <span className="absolute inset-x-0 top-0 h-[28%] bg-[linear-gradient(180deg,#FFD94A,#F7C51C)]" />
                    <span className="absolute inset-x-[16%] top-[40%] bottom-[14%] bg-[repeating-linear-gradient(180deg,#D9D4C2_0_0.12cqw,transparent_0.12cqw_0.75cqw)]" />
                </span>
            );
        case "calendar":
            return (
                <span className={`${box} bg-white flex flex-col items-center`}>
                    <span className="mt-[7%] text-[0.85cqw] font-semibold leading-none text-[#FF3B30]">NOV</span>
                    <span className="text-[2.3cqw] font-light leading-[1.05] text-ink-strong">29</span>
                </span>
            );
        case "music":
            return (
                <span className={`${box} bg-[linear-gradient(160deg,#FF7A9A,#FA2D55)] flex items-center justify-center`}>
                    <span className="text-white text-[2.5cqw] leading-none">♪</span>
                </span>
            );
        case "clock":
            return (
                <span className={`${box} bg-[#1C1C1E] flex items-center justify-center`}>
                    <span className="relative w-[78%] h-[78%] rounded-full bg-white">
                        <span className="absolute left-1/2 bottom-1/2 w-[0.2cqw] h-[38%] -ml-[0.1cqw] origin-bottom rotate-[40deg] bg-ink-strong rounded-full" />
                        <span className="absolute left-1/2 bottom-1/2 w-[0.15cqw] h-[44%] -ml-[0.075cqw] origin-bottom rotate-[200deg] bg-[#FF9500] rounded-full" />
                    </span>
                </span>
            );
        default:
            return (
                <span className={`${box} bg-[linear-gradient(180deg,#B9BEC6,#7D838D)] flex items-center justify-center`}>
                    <span className="w-[56%] h-[56%] rounded-full border-[0.55cqw] border-dashed border-[#E9ECF0] bg-[radial-gradient(circle,#8E949D_32%,transparent_33%)]" />
                </span>
            );
    }
}

function RunningDot({ on = true }: { on?: boolean }) {
    return <span className={`absolute -bottom-[0.65cqw] left-1/2 -ml-[0.25cqw] w-[0.5cqw] h-[0.5cqw] rounded-full bg-[#3A3A3C] transition-opacity duration-300 ${on ? "" : "opacity-0"}`} />;
}


/* ------------------------------------------------------------------ */
/* The pages (each fills the browser's page area: 63 × 40.5 cqw)       */
/* ------------------------------------------------------------------ */

/** A PDF as the browser shows it: grey surround, the page, and the floating page/zoom pill. */
function PdfFrame({ children, page, pages, scrolling = false }: { children: React.ReactNode; page: number; pages: number; scrolling?: boolean }) {
    return (
        <div className="absolute inset-0 bg-[#8C8C8C] overflow-hidden">
            {children}
            {/* The overlay scrollbar, shown while scrolling (as on a Mac), its thumb at the page being read */}
            {scrolling && (
                <span className="absolute right-[0.4cqw] top-[0.6cqw] bottom-[0.6cqw] w-[0.8cqw]">
                    <span
                        className="absolute inset-x-0 h-[9%] rounded-full bg-black/45 transition-[top] duration-100 ease-linear"
                        style={{ top: `${((page - 1) / (pages - 1)) * 91}%` }}
                    />
                </span>
            )}
            <span className="absolute left-1/2 bottom-[1.6cqw] -translate-x-1/2 flex items-center gap-[1.2cqw] h-[2.8cqw] px-[1.4cqw] rounded-[0.8cqw] bg-[#3A3A3C]/55 backdrop-blur-[1.2cqw] backdrop-saturate-150 text-[1cqw] text-white shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.3)]">
                <span className="text-[1.3cqw] leading-none">−</span>
                <span className="text-[1.3cqw] leading-none">+</span>
                <span className="w-[0.08cqw] h-[1.4cqw] bg-white/30" />
                <span className="tabular-nums">
                    Page {page} of {pages}
                </span>
            </span>
        </div>
    );
}

/** A circled phrase, in red pen. */
function Circled({ children }: { children: React.ReactNode }) {
    return (
        <span className="relative">
            {children}
            <span className="absolute -inset-x-[0.5cqw] -inset-y-[0.15cqw] rounded-[50%] border-[0.14cqw] border-[#D93025] -rotate-2" />
        </span>
    );
}

/** The reviewer: one page of it (drawn twice so the scroll loops). */
const REVIEWER_SHEET = (
    <div className="relative h-[51.8cqw] mb-[2cqw] bg-white px-[3.6cqw] pt-[3cqw] shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.35)] text-[1.15cqw] leading-[1.55] text-[#2A2A2A] overflow-hidden">
        <p className="text-[0.8cqw] font-semibold tracking-[0.14em] text-[#8A8F98]">PSYC 101 · UNIT 3 REVIEWER</p>
        <p className="mt-[0.3cqw] text-[2.2cqw] font-bold leading-tight text-[#1D2433]">How Memory Works</p>
        <p className="mt-[0.7cqw]">Your brain keeps what you learn in three stages.</p>
        {/* The three stages, as a figure */}
        <div className="mt-[1.2cqw] flex items-center gap-[0.6cqw] text-[0.95cqw] font-semibold text-center">
            {["Sensory", "Short-term", "Long-term"].map((s, i) => (
                <span key={s} className="contents">
                    {i > 0 && <span className="text-[#8A8F98]">→</span>}
                    <span className={`flex-1 rounded-[0.5cqw] py-[0.6cqw] ${["bg-[#FDECEA] text-[#B3261E]", "bg-[#FFF4D6] text-[#8A5A00]", "bg-[#E3F4EA] text-[#1E6B41]"][i]}`}>{s}</span>
                </span>
            ))}
        </div>
        <p className="mt-[1.3cqw] text-[1.4cqw] font-bold text-[#1D2433]">1&nbsp;&nbsp;Sensory memory</p>
        <p>• Holds what you see and hear for about a second.</p>
        <p>• Only what you pay attention to moves on.</p>
        <p className="mt-[0.9cqw] text-[1.4cqw] font-bold text-[#1D2433]">2&nbsp;&nbsp;Short-term memory</p>
        <p>
            • Holds <Circled>about 7 items</Circled> for 20–30 seconds.
            <span className="ml-[1.2cqw] inline-block -rotate-6 italic font-semibold text-[#D93025]">on the quiz!</span>
        </p>
        <p>
            • <mark className="bg-[#FFF176] text-inherit px-[0.15cqw]">Repeating it keeps it there longer.</mark>
        </p>
        <p className="mt-[0.9cqw] text-[1.4cqw] font-bold text-[#1D2433]">3&nbsp;&nbsp;Long-term memory</p>
        <p>• Can last a lifetime, with no known limit.</p>
        <p>
            • <mark className="bg-[#FFF176] text-inherit px-[0.15cqw]">Short breaks between study sessions help your brain store what you learned.</mark>
        </p>
        <p className="absolute inset-x-[3.6cqw] bottom-[2.2cqw] flex justify-between text-[0.85cqw] text-[#8A8F98]">
            <span>PSYC 101 · Unit 3 Reviewer</span>
            <span>Prof. Reyes</span>
        </p>
    </div>
);

/** The reviewer, creeping by (before Pawse) or flying by (the time-lapse). */
const ReviewerPage = memo(function ReviewerPage({ page, speed }: { page: number; speed: "slow" | "fast" | "still" }) {
    return (
        <PdfFrame page={page} pages={12} scrolling={speed !== "still"}>
            <div className="absolute left-1/2 -translate-x-1/2 top-[1.6cqw] w-[40cqw]">
                <div className={speed === "still" ? "" : `lp-pages ${speed === "fast" ? "is-fast" : ""}`}>
                    {REVIEWER_SHEET}
                    {REVIEWER_SHEET}
                </div>
            </div>
        </PdfFrame>
    );
});

const PAST_EXAM = (
    <PdfFrame page={1} pages={4}>
        <div className="absolute left-1/2 -translate-x-1/2 top-[1.6cqw] w-[40cqw] h-[51.8cqw] bg-white px-[3.6cqw] pt-[3cqw] text-[1.15cqw] leading-[1.5] text-[#2A2A2A] shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.35)]">
            <p className="text-[0.8cqw] font-semibold tracking-[0.14em] text-[#8A8F98]">PSYC 101 · MIDTERM 2025</p>
            <p className="mt-[0.3cqw] text-[1.8cqw] font-bold text-[#1D2433]">Part I: Memory</p>
            {["Name the three stages of memory.", "About how many items can short-term memory hold?", "What is the spacing effect? Give one example."].map((q, i) => (
                <div key={q} className="mt-[1.4cqw]">
                    <p>
                        {i + 1}. {q}
                    </p>
                    <span className="mt-[1.6cqw] block h-[0.08cqw] bg-[#C9CDD2]" />
                    <span className="mt-[1.6cqw] block h-[0.08cqw] bg-[#C9CDD2]" />
                </div>
            ))}
        </div>
    </PdfFrame>
);

/** A video thumbnail's art: a flat colour scene with a big word, or a pixel cat. */
function Thumb({ tone, word, cat = false, length, className = "" }: { tone: string; word?: string; cat?: boolean; length: string; className?: string }) {
    return (
        <span className={`relative block overflow-hidden rounded-[0.6cqw] ${className}`} style={{ background: tone }}>
            {word && <span className="absolute left-[8%] top-[14%] w-[70%] text-[0.95cqw] font-black uppercase leading-[1.05] text-white [text-shadow:0_0.1cqw_0.3cqw_rgb(0_0_0/0.35)]">{word}</span>}
            {cat && (
                <span className="absolute right-[6%] bottom-0 h-[92%] aspect-square overflow-hidden">
                    <img src="/sprites/void-body-idle-sheet.png" alt="" draggable={false} className="absolute left-0 top-0 h-full max-w-none w-[500%] [image-rendering:pixelated]" />
                </span>
            )}
            <span className="absolute right-[4%] bottom-[6%] rounded-[0.25cqw] bg-black/75 px-[0.3cqw] py-[0.1cqw] text-[0.7cqw] font-semibold leading-none text-white">{length}</span>
        </span>
    );
}

const UP_NEXT = [
    { title: "10 Study Habits That Actually Work", by: "StudyWell", views: "2.1M views", tone: "linear-gradient(135deg,#0F9D8A,#2BC4A8)", word: "Study habits", length: "12:08" },
    { title: "Why You Forget Everything You Read", by: "Mind Basics", views: "940K views", tone: "linear-gradient(135deg,#F2994A,#F2C94C)", word: "Why you forget", length: "8:41" },
    { title: "Cats Being Dramatic for 10 Minutes", by: "PetClips", views: "18M views", tone: "linear-gradient(135deg,#FFB4C6,#FFD8A8)", cat: true, length: "10:02" },
    { title: "A Day in My Life as a Student", by: "Jae Studies", views: "310K views", tone: "linear-gradient(135deg,#5B6CFF,#9B8CFF)", word: "Day in my life", length: "15:30" },
    { title: "How to Take Notes Fast", by: "StudyWell", views: "1.4M views", tone: "linear-gradient(135deg,#2D9CDB,#56CCF2)", word: "Notes fast", length: "9:12" },
];

/** A video site: the player, the title and channel, and the "Up next" column (the real distraction). */
const VIDEO_PAGE = (
    <div className="absolute inset-0 bg-white text-[#0F0F0F]">
        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 h-[3.6cqw] flex items-center gap-[1.2cqw] px-[2cqw] text-[#0F0F0F]">
            <Icon d={ICON.menu} size={1.4} />
            <Favicon kind="video" size={1.7} />
            <span className="ml-[8cqw] flex items-center w-[22cqw] h-[2.2cqw] rounded-full border-[0.08cqw] border-[#D0D0D0] pl-[1.2cqw] text-[1cqw] text-[#555]">how memory works</span>
            <span className="-ml-[1.2cqw] flex items-center justify-center w-[3.2cqw] h-[2.2cqw] rounded-r-full bg-[#F2F2F2] border-[0.08cqw] border-[#D0D0D0] text-[#555]">
                <Icon d={ICON.search} size={1.1} />
            </span>
            <span className="ml-auto flex items-center gap-[1.2cqw] text-[#555]">
                <Icon d={ICON.bell} size={1.3} />
                <span className="w-[1.9cqw] h-[1.9cqw] rounded-full bg-[#C9D6E3]" />
            </span>
        </div>
        {/* Player */}
        <div className="absolute left-[2.5cqw] top-[5.2cqw] w-[35cqw] h-[19.7cqw] rounded-[0.8cqw] overflow-hidden bg-[linear-gradient(135deg,#1E2A4A,#4B3A7A)]">
            <span className="absolute left-[2.4cqw] top-[2.6cqw] text-[2.8cqw] font-black uppercase leading-[1.02] text-white">
                How
                <br />
                memory
                <br />
                works
            </span>
            {/* A brain, drawn */}
            <svg viewBox="0 0 40 32" aria-hidden="true" className="absolute right-[2.4cqw] top-[3cqw] w-[15cqw] h-auto">
                <path d="M20 4c-3-3-9-2-10 2-5 0-8 5-6 9-3 3-2 9 3 10 1 4 7 5 10 2 1 2 2 2 3 2s2 0 3-2c3 3 9 2 10-2 5-1 6-7 3-10 2-4-1-9-6-9-1-4-7-5-10-2z" fill="#FF8FB1" stroke="#fff" strokeWidth="1.2" />
                <path d="M20 5v22M12 11c2 1 3 3 2 5M28 11c-2 1-3 3-2 5M9 19c2 0 4 1 4 3M31 19c-2 0-4 1-4 3" fill="none" stroke="#C2457A" strokeWidth="1.1" strokeLinecap="round" />
            </svg>
            {/* Controls */}
            <span className="absolute inset-x-0 bottom-0 h-[4.6cqw] bg-[linear-gradient(transparent,rgb(0_0_0/0.6))]" />
            <span className="absolute left-[1.2cqw] right-[1.2cqw] bottom-[3cqw] h-[0.3cqw] rounded-full bg-white/30">
                <span className="lp-video-progress block h-full rounded-full bg-[#8C6CFF]" />
            </span>
            <span className="absolute left-[1.2cqw] bottom-[0.9cqw] flex items-center gap-[1.2cqw] text-[0.95cqw] text-white">
                <span className="flex gap-[0.3cqw]">
                    <span className="w-[0.35cqw] h-[1.2cqw] bg-white" />
                    <span className="w-[0.35cqw] h-[1.2cqw] bg-white" />
                </span>
                <span className="tabular-nums">1:42 / 5:03</span>
            </span>
        </div>
        {/* Title and channel */}
        <p className="absolute left-[2.5cqw] top-[26.2cqw] w-[35cqw] text-[1.5cqw] font-bold leading-tight">How Memory Works (in 5 Minutes)</p>
        <div className="absolute left-[2.5cqw] top-[29.2cqw] w-[35cqw] flex items-center gap-[0.9cqw]">
            <span className="w-[2.4cqw] h-[2.4cqw] rounded-full bg-[linear-gradient(135deg,#FF8FB1,#8C6CFF)]" />
            <span className="leading-tight">
                <span className="block text-[1.05cqw] font-semibold">Mind Basics</span>
                <span className="block text-[0.85cqw] text-[#606060]">482K subscribers</span>
            </span>
            <span className="ml-[0.6cqw] rounded-full bg-[#0F0F0F] px-[1.2cqw] py-[0.55cqw] text-[0.95cqw] font-semibold leading-none text-white">Subscribe</span>
            <span className="ml-auto flex items-center gap-[0.5cqw] rounded-full bg-[#F2F2F2] px-[1.1cqw] py-[0.45cqw] text-[0.95cqw] leading-none">
                <Icon d={ICON.thumbsUp} size={1.1} /> 12K
            </span>
            <span className="rounded-full bg-[#F2F2F2] px-[1.1cqw] py-[0.55cqw] text-[0.95cqw] leading-none">Share</span>
        </div>
        <p className="absolute left-[2.5cqw] top-[33cqw] w-[35cqw] rounded-[0.6cqw] bg-[#F2F2F2] px-[1cqw] py-[0.6cqw] text-[0.9cqw] leading-snug text-[#333]">
            <span className="font-semibold">1.2M views · 2 years ago</span> &nbsp;Sensory, short-term and long-term memory, explained with…
        </p>
        {/* Up next */}
        <div className="absolute left-[39.5cqw] w-[19cqw] top-[5.2cqw]">
            {UP_NEXT.map((v) => (
                <div key={v.title} className="flex gap-[0.7cqw] h-[5.2cqw] mb-[0.8cqw]">
                    <Thumb tone={v.tone} word={v.word} cat={v.cat} length={v.length} className="w-[8.4cqw] h-[4.7cqw] shrink-0" />
                    <span className="min-w-0 leading-tight">
                        <span className="block text-[0.9cqw] font-semibold line-clamp-2">{v.title}</span>
                        <span className="mt-[0.2cqw] block text-[0.75cqw] text-[#606060] truncate">{v.by}</span>
                        <span className="block text-[0.75cqw] text-[#606060] truncate">{v.views}</span>
                    </span>
                </div>
            ))}
        </div>
    </div>
);

const LECTURE_PAGE = (
    <div className="absolute inset-0 bg-[#F1F3F4]">
        <div className="absolute inset-x-0 top-0 h-[3.2cqw] flex items-center gap-[1cqw] px-[1.6cqw] bg-white border-b-[0.08cqw] border-[#DADCE0]">
            <Favicon kind="slides" size={1.6} />
            <span className="text-[1.1cqw] font-medium">Lecture 6: Memory &amp; Learning</span>
            <span className="ml-auto rounded-full bg-[#F4B400] px-[1.2cqw] py-[0.45cqw] text-[0.95cqw] font-semibold leading-none text-[#3B2A00]">Present</span>
        </div>
        {/* The slide list */}
        <div className="absolute left-[1.4cqw] top-[4.6cqw] w-[9cqw] flex flex-col gap-[1cqw]">
            {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`flex gap-[0.5cqw] text-[0.75cqw] text-[#5F6368]`}>
                    {i + 1}
                    <span className={`block w-[7.6cqw] h-[4.3cqw] rounded-[0.3cqw] bg-white ${i === 1 ? "ring-[0.2cqw] ring-[#F4B400]" : "ring-[0.08cqw] ring-[#DADCE0]"}`}>
                        <span className="block mx-[0.8cqw] mt-[0.9cqw] h-[0.5cqw] w-[60%] rounded-full bg-[#BDC1C6]" />
                        <span className="block mx-[0.8cqw] mt-[0.5cqw] h-[0.35cqw] w-[80%] rounded-full bg-[#E0E3E7]" />
                        <span className="block mx-[0.8cqw] mt-[0.35cqw] h-[0.35cqw] w-[70%] rounded-full bg-[#E0E3E7]" />
                    </span>
                </span>
            ))}
        </div>
        {/* The slide */}
        <div className="absolute left-[13cqw] top-[4.6cqw] w-[47cqw] h-[26.4cqw] bg-white shadow-[0_0.2cqw_0.8cqw_rgb(0_0_0/0.15)] px-[3.5cqw] pt-[3.4cqw]">
            <p className="text-[2.2cqw] font-bold text-[#1D2433]">Why do we forget?</p>
            <span className="block mt-[0.6cqw] w-[6cqw] h-[0.4cqw] bg-[#F4B400]" />
            <p className="mt-[1.6cqw] text-[1.25cqw] leading-[1.7] text-[#3C4043]">
                • We don&apos;t pay attention in the first place
                <br />• We never review it
                <br />• We cram it all at once
            </p>
        </div>
    </div>
);

const SEARCH_PAGE = (
    <div className="absolute inset-0 bg-white px-[4cqw] pt-[2cqw] text-[#202124]">
        <div className="flex items-center gap-[1.4cqw]">
            <Favicon kind="search" size={2} />
            <span className="flex items-center justify-between w-[34cqw] h-[3cqw] rounded-full px-[1.4cqw] shadow-[0_0.1cqw_0.5cqw_rgb(0_0_0/0.2)] text-[1.15cqw]">
                spacing effect
                <Icon d={ICON.search} size={1.2} color="#3B82F6" />
            </span>
        </div>
        <div className="mt-[1.2cqw] ml-[3.4cqw] flex gap-[2cqw] text-[0.95cqw] text-[#5F6368]">
            <span className="text-[#1A73E8] font-semibold border-b-[0.2cqw] border-[#1A73E8] pb-[0.4cqw]">All</span>
            <span>Images</span>
            <span>Videos</span>
            <span>News</span>
        </div>
        <div className="ml-[3.4cqw] mt-[1.4cqw] w-[44cqw] flex gap-[1.6cqw] rounded-[0.8cqw] border-[0.08cqw] border-[#DADCE0] p-[1.4cqw]">
            <p className="flex-1 text-[1.05cqw] leading-snug">
                <span className="font-bold">The spacing effect:</span> we remember more when study is spread out over time, with breaks, than when it&apos;s crammed into one session.
            </p>
            {/* The forgetting curve, with reviews */}
            <svg viewBox="0 0 40 24" aria-hidden="true" className="w-[11cqw] h-auto shrink-0">
                <path d="M2 22h36M2 2v20" stroke="#BDC1C6" strokeWidth="0.8" fill="none" />
                <path d="M3 3c3 9 5 12 9 13M12 5c3 6 6 8 11 9M23 6c4 4 8 5 14 5" stroke="#1A73E8" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                <path d="M12 16V5M23 14V6" stroke="#1A73E8" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
            </svg>
        </div>
        {[
            { site: "psychology.example › memory", title: "Spacing Effect: Why Breaks Help You Remember" },
            { site: "learning.example › study-tips", title: "How to Use Spaced Study Sessions" },
        ].map((r) => (
            <div key={r.title} className="ml-[3.4cqw] mt-[1.8cqw] w-[44cqw]">
                <p className="text-[0.85cqw] text-[#4D5156]">{r.site}</p>
                <p className="text-[1.3cqw] text-[#1A0DAB]">{r.title}</p>
                <span className="mt-[0.5cqw] block h-[0.6cqw] w-[95%] rounded-full bg-[#E3E5E8]" />
                <span className="mt-[0.4cqw] block h-[0.6cqw] w-[70%] rounded-full bg-[#E3E5E8]" />
            </div>
        ))}
    </div>
);

const MAIL = [
    { from: "Group 4", subject: "Who's doing the slides for Friday?", time: "8:41 PM", unread: true },
    { from: "Campus Store", subject: "Last day: 20% off hoodies", time: "7:58 PM", unread: true },
    { from: "Prof. Reyes", subject: "Reminder: quiz on Thursday", time: "6:15 PM", unread: true },
    { from: "Org Chair", subject: "Meeting moved to 5 PM", time: "4:02 PM", unread: false },
    { from: "Study Group", subject: "Library, tomorrow at 3?", time: "1:20 PM", unread: false },
    { from: "Registrar", subject: "Enrollment for next term opens", time: "Nov 28", unread: false },
];

const MAIL_PAGE = (
    <div className="absolute inset-0 bg-[#F6F8FC] text-[#202124]">
        <div className="absolute left-[1.4cqw] top-[1.4cqw] w-[11cqw]">
            <span className="flex items-center gap-[0.6cqw] w-fit rounded-[1cqw] bg-[#C2E7FF] px-[1.2cqw] py-[0.9cqw] text-[1cqw] font-semibold leading-none">
                <Icon d={ICON.pen} size={1.1} /> Compose
            </span>
            {[
                ["Inbox", "12"],
                ["Starred", ""],
                ["Sent", ""],
                ["Drafts", "2"],
            ].map(([name, n], i) => (
                <span key={name} className={`mt-[0.5cqw] flex justify-between rounded-r-full px-[1cqw] py-[0.45cqw] text-[0.95cqw] ${i === 0 ? "bg-[#D3E3FD] font-bold" : ""}`}>
                    {name}
                    <span>{n}</span>
                </span>
            ))}
        </div>
        <div className="absolute left-[13.5cqw] right-[1.4cqw] top-[1.4cqw] bottom-[1.4cqw] rounded-[1cqw] bg-white overflow-hidden">
            {MAIL.map((m) => (
                <div key={m.subject} className={`flex items-center gap-[1cqw] h-[3.4cqw] px-[1.4cqw] border-b-[0.08cqw] border-[#EEF0F2] text-[1cqw] ${m.unread ? "font-bold" : "bg-[#F8FAFD] text-[#5F6368]"}`}>
                    <span className="w-[10cqw] truncate">{m.from}</span>
                    <span className="flex-1 min-w-0 truncate">{m.subject}</span>
                    <span className="text-[0.85cqw]">{m.time}</span>
                </div>
            ))}
        </div>
    </div>
);

/** The summary, typed out as `p` goes 0 → 1. */
const SUMMARY_TITLE = "Why Breaks Help Memory";
const SUMMARY =
    "We remember more when we study in short sessions with breaks in between. A break gives the brain time to move what we just learned into long-term memory. Cramming for hours feels productive, but most of it is gone by the next day. So: study, rest, review.";

function DocPage({ p, settled }: { p: number; settled: boolean }) {
    const all = SUMMARY_TITLE.length + SUMMARY.length;
    const n = Math.round(all * p);
    const title = SUMMARY_TITLE.slice(0, n);
    const body = SUMMARY.slice(0, Math.max(0, n - SUMMARY_TITLE.length));
    const caret = <span className={`inline-block w-[0.12cqw] h-[1.2em] -mb-[0.2em] bg-[#1A73E8] ${settled ? "" : "lp-caret"}`} />;
    return (
        <div className="absolute inset-0 bg-[#F0F2F5] text-[#202124]">
            {/* Title and menus */}
            <div className="absolute inset-x-0 top-0 h-[4.4cqw] flex items-center gap-[0.9cqw] px-[1.4cqw] bg-white">
                <Favicon kind="doc" size={2} />
                <span className="leading-tight">
                    <span className="block text-[1.1cqw]">Summary: Why Breaks Help Memory</span>
                    <span className="flex gap-[0.9cqw] text-[0.85cqw] text-[#444]">
                        {["File", "Edit", "View", "Insert", "Format", "Tools"].map((m) => (
                            <span key={m}>{m}</span>
                        ))}
                    </span>
                </span>
                <span className="ml-auto rounded-full bg-[#C2E7FF] px-[1.3cqw] py-[0.55cqw] text-[0.95cqw] font-semibold leading-none">Share</span>
                <span className="w-[1.9cqw] h-[1.9cqw] rounded-full bg-[#C9D6E3]" />
            </div>
            {/* Formatting toolbar */}
            <div className="absolute left-[1.4cqw] right-[1.4cqw] top-[4.6cqw] h-[2.4cqw] flex items-center gap-[1.2cqw] rounded-full bg-[#EDF2FA] px-[1.4cqw] text-[0.9cqw] text-[#444]">
                <span>Normal text</span>
                <span className="w-[0.08cqw] h-[1.2cqw] bg-[#C7C7C7]" />
                <span>Sans</span>
                <span>11</span>
                <span className="w-[0.08cqw] h-[1.2cqw] bg-[#C7C7C7]" />
                <span className="font-bold">B</span>
                <span className="italic">I</span>
                <span className="underline">U</span>
                <span className="w-[0.08cqw] h-[1.2cqw] bg-[#C7C7C7]" />
                <Icon d={ICON.list} size={1.1} />
            </div>
            {/* The page */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[8.2cqw] w-[40cqw] bottom-0 bg-white px-[4cqw] pt-[3cqw] shadow-[0_0.1cqw_0.4cqw_rgb(0_0_0/0.15)]">
                <p className="text-[2cqw] font-bold leading-tight">
                    {title}
                    {n <= SUMMARY_TITLE.length && caret}
                </p>
                <p className="mt-[1cqw] text-[1.2cqw] leading-[1.6]">
                    {body}
                    {n > SUMMARY_TITLE.length && caret}
                </p>
            </div>
        </div>
    );
}

const CARDS = [
    ["Long-term memory", "Stores information for days to a lifetime."],
    ["Spacing effect", "Study spread out with breaks sticks better than cramming."],
    ["Retrieval practice", "Testing yourself to pull information back out."],
];

/**
 * The last three flashcards of round 2, `clicks` clicks in (laptop-script): a click
 * on the card flips it to the definition, a click on Know moves to the next card.
 */
const CardsPage = memo(function CardsPage({ clicks }: { clicks: number }) {
    const known = Math.floor(clicks / 2);
    const done = known >= CARDS.length;
    const card = CARDS[Math.min(known, CARDS.length - 1)];
    const back = clicks % 2 === 1;
    const count = 20 - CARDS.length + known;
    return (
        <div className="absolute inset-0 bg-[#F6F7FB] text-[#1D2433]">
            <div className="absolute inset-x-0 top-0 h-[3.4cqw] flex items-center gap-[1cqw] px-[2cqw] bg-white border-b-[0.08cqw] border-[#E6E8F0]">
                <Favicon kind="cards" size={1.6} />
                <span className="text-[1.1cqw] font-semibold">PSYC 101 · Unit 3</span>
                <span className="ml-[1cqw] rounded-full bg-[#EEF0F6] px-[0.9cqw] py-[0.35cqw] text-[0.95cqw] tabular-nums leading-none text-[#586380]">{count} / 20</span>
            </div>
            {/* Progress */}
            <span className="absolute left-[2cqw] right-[2cqw] top-[4.4cqw] h-[0.4cqw] rounded-full bg-[#E1E4ED]">
                <span className="block h-full rounded-full bg-[#7B61FF] transition-[width] duration-150" style={{ width: `${(count / 20) * 100}%` }} />
            </span>
            {/* The card (the script's AT_CARD is in its lower middle) */}
            <div
                key={clicks}
                className={`${clicks > 0 ? "lp-flip" : ""} absolute left-[12.5cqw] top-[6.6cqw] w-[38cqw] h-[20.4cqw] rounded-[1.2cqw] bg-white shadow-[0_0.5cqw_1.6cqw_rgb(40_50_90/0.15)] flex items-center justify-center px-[3cqw] text-center`}
            >
                {done ? (
                    <span className="text-[2cqw] font-bold text-[#18AE79]">Round 2 done: 20 / 20 ✓</span>
                ) : (
                    <>
                        <span className="absolute left-[1.6cqw] top-[1.2cqw] text-[0.9cqw] font-semibold text-[#586380]">{back ? "Definition" : "Term"}</span>
                        <span className={back ? "text-[1.55cqw] leading-snug" : "text-[2.3cqw] font-bold"}>{back ? card[1] : card[0]}</span>
                        <span className="absolute inset-x-0 bottom-[1.2cqw] text-[0.85cqw] text-[#9AA1B5]">{back ? "Know it? Mark it below" : "Click the card to flip"}</span>
                    </>
                )}
            </div>
            {/* Buttons (the script's AT_KNOW is Know's centre) */}
            <span className="absolute left-[14cqw] top-[29.4cqw] w-[16cqw] h-[3.6cqw] rounded-full border-[0.15cqw] border-[#F2994A] text-[#C4600F] text-[1.1cqw] font-semibold flex items-center justify-center">✗&nbsp; Still learning</span>
            <span className="absolute left-[33cqw] top-[29.4cqw] w-[16cqw] h-[3.6cqw] rounded-full bg-[#18AE79] text-white text-[1.1cqw] font-semibold flex items-center justify-center">✓&nbsp; Know</span>
        </div>
    );
});

/*
 * Confetti, as the course site throws it when an assignment is submitted: paper
 * bits bursting up from the Submit button and tumbling down across the page.
 * Placed by a fixed pseudo-random sequence, so every render (and the server's) agrees.
 */
const CONFETTI_COLORS = ["#F2C94C", "#EB5757", "#2D9CDB", "#27AE60", "#BB6BD9", "#F2994A", "#56CCF2"];
const CONFETTI = Array.from({ length: 42 }, (_, i) => {
    const r = (k: number) => {
        const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        return x - Math.floor(x);
    };
    return {
        dx: (r(1) - 0.5) * 70,
        up: 10 + r(2) * 16,
        fall: 30 + r(3) * 14,
        spin: (r(4) - 0.5) * 1440,
        delay: r(5) * 140,
        ms: 1500 + r(6) * 900,
        w: 0.5 + r(7) * 0.5,
        round: r(8) < 0.25,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    };
});

function Confetti() {
    return (
        <span aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden z-[2]">
            {CONFETTI.map((c, i) => (
                <span
                    key={i}
                    className="lp-confetti absolute"
                    style={
                        {
                            left: "21cqw",
                            top: "31.3cqw",
                            width: `${c.w}cqw`,
                            height: `${c.round ? c.w : c.w * 1.7}cqw`,
                            borderRadius: c.round ? "50%" : "0.08cqw",
                            background: c.color,
                            animationDuration: `${c.ms}ms`,
                            animationDelay: `${c.delay}ms`,
                            "--dx": `${c.dx.toFixed(2)}cqw`,
                            "--up": `${(-c.up).toFixed(2)}cqw`,
                            "--fall": `${c.fall.toFixed(2)}cqw`,
                            "--spin": `${c.spin.toFixed(0)}deg`,
                        } as React.CSSProperties
                    }
                />
            ))}
        </span>
    );
}

/** The course site's assignment page; `sent` once Submit is clicked (with confetti, unless `still`). */
const AssignmentPage = memo(function AssignmentPage({ sent, still = false }: { sent: boolean; still?: boolean }) {
    return (
        <div className="absolute inset-0 bg-white text-[#2D3B45]">
            {/* Course navigation */}
            <div className="absolute left-0 top-0 bottom-0 w-[11cqw] bg-[#23395B] pt-[1.4cqw] text-white">
                <span className="mx-auto flex items-center justify-center w-[3.4cqw] h-[3.4cqw] rounded-[0.6cqw] bg-white text-[1.8cqw] font-black text-[#23395B]">U</span>
                {[
                    [ICON.home, "Home"],
                    [ICON.book, "Modules"],
                    [ICON.pen, "Assignments"],
                    [ICON.chart, "Grades"],
                    [ICON.people, "People"],
                ].map(([d, name]) => (
                    <span key={name} className={`mt-[0.7cqw] flex items-center gap-[0.7cqw] px-[1.2cqw] py-[0.6cqw] text-[0.95cqw] ${name === "Assignments" ? "bg-white/15 border-l-[0.3cqw] border-white font-semibold" : "text-white/80"}`}>
                        <Icon d={d} size={1.15} />
                        {name}
                    </span>
                ))}
            </div>
            <div className="absolute left-[14cqw] right-[2.5cqw] top-[1.6cqw]">
                <p className="text-[0.95cqw] text-[#0770A3]">PSYC 101 › Assignments › Assignment 3</p>
                <div className={`mt-[0.8cqw] flex items-center gap-[0.8cqw] rounded-[0.5cqw] bg-[#E6F4EA] border-[0.1cqw] border-[#34A853] px-[1.2cqw] text-[1.05cqw] font-semibold text-[#1E6B41] overflow-hidden transition-[max-height,opacity,padding] duration-300 ${sent ? "max-h-[4cqw] py-[0.8cqw] opacity-100" : "max-h-0 py-0 opacity-0 border-transparent"}`}>
                    ✓ Submitted on Nov 29 at 8:31 PM. Nice work!
                </div>
                <p className="mt-[0.8cqw] text-[2cqw] font-bold leading-tight">Assignment 3: Memory in Everyday Life</p>
                <p className="mt-[0.6cqw] flex gap-[2cqw] text-[0.95cqw] text-[#6B7780]">
                    <span>
                        <b className="text-[#2D3B45]">Due</b> Nov 29, 11:59 PM
                    </span>
                    <span>
                        <b className="text-[#2D3B45]">Points</b> 20
                    </span>
                    <span>
                        <b className="text-[#2D3B45]">Submitting</b> a file upload
                    </span>
                </p>
                <span className="mt-[1cqw] block h-[0.08cqw] bg-[#E1E4E7]" />
                <p className="mt-[1cqw] text-[1.1cqw] leading-snug">Describe one way you&apos;ll use the spacing effect this week (1 page).</p>
            </div>
            {/* Upload */}
            <div className="absolute left-[14cqw] right-[2.5cqw] top-[20.6cqw] h-[6.6cqw] rounded-[0.6cqw] border-[0.12cqw] border-dashed border-[#B8C1C8] flex items-center gap-[1.2cqw] px-[1.6cqw]">
                <Icon d={ICON.upload} size={1.8} color="#6B7780" />
                <span className="flex items-center gap-[0.7cqw] rounded-[0.5cqw] bg-[#F5F7F8] px-[1cqw] py-[0.6cqw] text-[1.05cqw]">
                    <Favicon kind="pdf" />
                    assignment-3.pdf
                    <span className="text-[#6B7780]">248 KB</span>
                    <span className="text-[#18AE79] font-bold">✓</span>
                </span>
            </div>
            {/* Submit: centre at AT_SUBMIT */}
            <span
                className={`absolute left-[14cqw] top-[29.5cqw] w-[14cqw] h-[3.6cqw] rounded-[0.5cqw] flex items-center justify-center text-[1.15cqw] font-semibold text-white transition-colors duration-200 ${sent ? "bg-[#2E7D5B]" : "bg-[#0770A3]"}`}
            >
                {sent ? "Submitted ✓" : "Submit Assignment"}
            </span>
            {sent && !still && <Confetti />}
        </div>
    );
});


/* ------------------------------------------------------------------ */
/* The desktop                                                         */
/* ------------------------------------------------------------------ */

/**
 * The pointer, moved every frame from the script (laptop-script) on the show's
 * own clock, so it is exactly where the screen expects it: no CSS transitions to
 * lag behind. Its looks (arrow, pointing hand, I-beam) all have their hotspot at
 * (0, 0), where a click dips it. Paused while the screen is off-screen.
 */
function ScreenPointer({ playAt, running, off }: { playAt: number | null; running: boolean; off: boolean }) {
    const boxRef = useRef<HTMLDivElement>(null);
    const dipRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const box = boxRef.current;
        const dip = dipRef.current;
        if (off || !box || !dip) return;
        const arts = dip.querySelectorAll<HTMLElement>("[data-look]");
        let raf = 0;
        let visible = true;
        let shown: Look | null = null;
        const frame = () => {
            raf = 0;
            const p = pointerAt(vnow(), playAt);
            box.style.transform = `translate(${p.x.toFixed(2)}cqw, ${p.y.toFixed(2)}cqw)`;
            box.style.opacity = p.hidden ? "0" : "1";
            dip.style.transform = p.press > 0 ? `scale(${(1 - 0.2 * p.press).toFixed(3)})` : "";
            if (p.look !== shown) {
                shown = p.look;
                arts.forEach((a) => (a.style.display = a.dataset.look === p.look ? "block" : "none"));
            }
            // Only keep drawing while the show's clock runs and the screen is in view.
            if (visible && running) raf = requestAnimationFrame(frame);
        };
        const io = new IntersectionObserver(([entry]) => {
            visible = !!entry?.isIntersecting;
            if (visible && running && !raf) raf = requestAnimationFrame(frame);
        });
        io.observe(box.parentElement ?? box);
        raf = requestAnimationFrame(frame);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            io.disconnect();
        };
    }, [playAt, running, off]);

    const shadow = "drop-shadow-[0_0.15cqw_0.2cqw_rgb(0_0_0/0.3)]";
    return (
        <div ref={boxRef} aria-hidden="true" className={`absolute left-0 top-0 z-[5] transition-opacity duration-150 ${off ? "opacity-0" : ""}`}>
            <div ref={dipRef} className="relative origin-top-left">
                <svg data-look="arrow" viewBox="0 0 12 17" className={`absolute left-0 top-0 w-[3.2cqw] h-auto ${shadow}`}>
                    <path d="M1 1v13.2l3.3-3.2 2.3 5.1 2.3-1-2.3-5H11z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
                </svg>
                <svg data-look="hand" viewBox="0 0 16 18" style={{ display: "none" }} className={`absolute left-0 top-0 w-[3.4cqw] h-auto -translate-x-[37.5%] -translate-y-[8%] ${shadow}`}>
                    <path
                        d="M6 1.5c.8 0 1.4.6 1.4 1.4v5.2l.5-.1c.7-.2 1.4.2 1.6.9l.1.3.4-.1c.7-.2 1.4.2 1.6.9l.1.3.3-.1c.8-.2 1.6.3 1.7 1.1l.3 2.3c.2 1.6-.3 3.2-1.4 4.3l-.4.5H6.9l-.5-.6-3.8-4.6c-.5-.6-.4-1.5.2-2 .6-.4 1.4-.3 1.9.2l.9 1V2.9c0-.8.6-1.4 1.4-1.4z"
                        fill="#fff"
                        stroke="#111"
                        strokeWidth="1"
                        strokeLinejoin="round"
                    />
                </svg>
                <svg data-look="text" viewBox="0 0 8 18" style={{ display: "none" }} className={`absolute left-0 top-0 w-[1.1cqw] h-auto -translate-x-1/2 -translate-y-1/2 ${shadow}`}>
                    <path d="M1.5 1.5h5M4 1.5v15M1.5 16.5h5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
                    <path d="M1.5 1.5h5M4 1.5v15M1.5 16.5h5" fill="none" stroke="#111" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
            </div>
        </div>
    );
}

/** Before Pawse, the idle scene (tab showing, tab hovered, whole seconds) on the show's clock; held at `frozen` once set. */
function useIdleScene(frozen: number | null, running: boolean) {
    const [scene, setScene] = useState<{ show: number; hover?: number; sec: number }>({ show: 0, sec: 0 });
    useEffect(() => {
        const tick = () => {
            const t = frozen ?? vnow();
            const s = idleScene(t);
            const sec = Math.max(0, Math.floor(t / 1000));
            // Re-render only when something visible changes.
            setScene((p) => (p.show === s.show && p.hover === s.hover && p.sec === sec ? p : { ...s, sec }));
        };
        tick();
        if (frozen !== null || !running) return;
        const id = window.setInterval(tick, 40);
        return () => window.clearInterval(id);
    }, [frozen, running]);
    return scene;
}

/** The Clock app's timer: an orange ring running down around the time, the end time, Cancel and Pause. */
const ClockTimer = memo(function ClockTimer({ left, gone }: { left: number; gone: boolean }) {
    const r = 15.5;
    const C = 2 * Math.PI * r;
    const minutes = 42 + Math.ceil(left / 60);
    return (
        <div className={`absolute left-[71cqw] top-[41.5cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden bg-[#1C1C1E]/60 backdrop-blur-[2cqw] backdrop-saturate-[1.8] text-white shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.5),0_0_0_0.08cqw_rgb(255_255_255/0.1)] transition-[opacity,transform] duration-500 ${gone ? "opacity-0 scale-90" : ""}`}>
            <div className="relative h-[2.4cqw] flex items-center px-[1cqw]">
                <Lights size={0.85} />
                <span className="absolute inset-x-0 text-center text-[1cqw] font-semibold text-[#AEAEB2]">Timers</span>
            </div>
            <div className="flex items-center gap-[1.2cqw] px-[1.4cqw] pb-[1.3cqw]">
                <span className="relative w-[9.4cqw] h-[9.4cqw] shrink-0">
                    <svg viewBox="0 0 34 34" aria-hidden="true" className="absolute inset-0 w-full h-full -rotate-90">
                        <circle cx="17" cy="17" r={r} fill="none" stroke="#3A3A3C" strokeWidth="1.4" />
                        <circle cx="17" cy="17" r={r} fill="none" stroke="#FF9F0A" strokeWidth="1.4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / PLAIN_LENGTH)} />
                    </svg>
                    <span className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[2.3cqw] font-light tabular-nums leading-none">{clock(left)}</span>
                        <span className="mt-[0.5cqw] flex items-center gap-[0.25cqw] text-[0.8cqw] text-[#AEAEB2] leading-none">
                            <Icon d={ICON.bell} size={0.8} />
                            {7 + Math.floor(minutes / 60)}:{String(minutes % 60).padStart(2, "0")}
                        </span>
                    </span>
                </span>
                <span className="flex gap-[0.7cqw]">
                    <span className="w-[3.3cqw] h-[3.3cqw] rounded-full bg-white/15 flex items-center justify-center text-[0.75cqw]">Cancel</span>
                    <span className="w-[3.3cqw] h-[3.3cqw] rounded-full bg-[#4A3712] text-[#FF9F0A] flex items-center justify-center text-[0.75cqw]">Pause</span>
                </span>
            </div>
        </div>
    );
});

/**
 * The desktop's wallpaper: the image at WALLPAPER (in public/, cropped to fill
 * the 16:10 screen, centred), over the drawn one below as a fallback while it
 * loads or if it's missing.
 */
const WALLPAPER = "/app/wallpaper.jpg";
const WALLPAPER_BG = [
    `url(${WALLPAPER})`,
    "radial-gradient(120% 60% at 15% 105%,#5E8FB8 0%,#5E8FB8 38%,transparent 39%)",
    "radial-gradient(110% 55% at 85% 110%,#7FA9CB 0%,#7FA9CB 42%,transparent 43%)",
    "radial-gradient(140% 70% at 50% 120%,#A9C7E0 0%,#A9C7E0 50%,transparent 51%)",
    "linear-gradient(180deg,#9CC8EE 0%,#CFE3F4 45%,#F7DCC8 100%)",
].join(", ");

/** How long Pawse's notification shows when the session ends (a Mac banner's few seconds). */
const NOTICE_MS = 4500;

/**
 * Pawse's notification as the focus session ends: a Mac banner sliding in at the
 * top right (the app really sends one; no sound on a web page).
 */
const SessionNotice = memo(function SessionNotice({ on }: { on: boolean }) {
    return (
        <div
            className={`absolute right-[1.4cqw] top-[3.6cqw] z-[6] w-[31cqw] flex items-start gap-[1cqw] rounded-[1.4cqw] bg-white/55 backdrop-blur-[2cqw] backdrop-saturate-[1.8] px-[1.2cqw] py-[1.1cqw] shadow-[0_1cqw_3cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.1)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(.2,.9,.3,1.1)] ${on ? "" : "translate-x-[110%] opacity-0"}`}
        >
            <span className="w-[3.2cqw] h-[3.2cqw] shrink-0 rounded-[0.8cqw] bg-[url(/app/app-icon.png)] bg-cover [image-rendering:pixelated]" />
            <span className="min-w-0 leading-snug">
                <span className="flex justify-between text-[0.85cqw] text-[#6E6E73]">
                    <span className="font-semibold tracking-wide">PAWSE</span>
                    <span>now</span>
                </span>
                <span className="block text-[1.15cqw] font-semibold text-[#1D1D1F]">Focus session complete</span>
                <span className="block text-[1.05cqw] text-[#3C3C43]">50 minutes with Void. Time for a 10-minute break!</span>
            </span>
        </div>
    );
});

/** The Notes app (its sidebar hidden): a toolbar of icons, the note's date, its title and checklist. */
function NotesWindow({ ticked, settled }: { ticked: (t: number) => boolean; settled: boolean }) {
    return (
        <div className="absolute left-[61cqw] top-[8.5cqw] z-[1] w-[36cqw] rounded-[1.1cqw] overflow-hidden bg-white/70 backdrop-blur-[2cqw] backdrop-saturate-[1.8] shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12),inset_0_0.08cqw_0_rgb(255_255_255/0.8)]">
            <div className="h-[3.4cqw] flex items-center gap-[1.1cqw] px-[1.3cqw] text-[#8E8E93] bg-white/35 border-b-[0.08cqw] border-black/[0.06]">
                <Lights size={0.95} />
                <span className="ml-[0.6cqw] flex items-center gap-[0.9cqw]">
                    <Icon d={ICON.list} size={1.25} />
                    <Icon d={ICON.grid} size={1.15} />
                </span>
                <Icon d={ICON.trash} size={1.25} />
                <span className="ml-auto flex items-center gap-[1cqw]">
                    <span className="text-[1.1cqw] font-medium leading-none">Aa</span>
                    <Icon d={ICON.check} size={1.25} />
                    <Icon d={ICON.table} size={1.25} />
                    <Icon d={ICON.clip} size={1.25} />
                    <Icon d={ICON.compose} size={1.25} />
                    <Icon d={ICON.search} size={1.2} />
                </span>
            </div>
            <div className="px-[2.4cqw] pt-[1.1cqw] pb-[1.8cqw] text-[1.2cqw] leading-[1.7] text-[#1D1D1F]">
                <p className="text-center text-[0.9cqw] text-[#8E8E93]">November 29, 2026 at 7:30 PM</p>
                <p className="mt-[0.6cqw] text-[1.8cqw] font-bold leading-tight">PSYC 101 – Unit 3</p>
                {CHECKLIST.map(({ item, at: t }) => {
                    const done = ticked(t);
                    return (
                        <p key={item} className="flex items-center gap-[0.8cqw] mt-[0.35cqw]">
                            <span className={`w-[1.3cqw] h-[1.3cqw] shrink-0 rounded-full border-[0.12cqw] flex items-center justify-center transition-colors duration-200 ${done ? "bg-[#F5B300] border-[#F5B300]" : "border-[#C7C7CC]"} ${done && t >= 0 && !settled ? "lp-tick" : ""}`}>
                                {done && <span className="w-[0.6cqw] h-[0.35cqw] -mt-[0.15cqw] border-l-[0.17cqw] border-b-[0.17cqw] border-white -rotate-45" />}
                            </span>
                            {item}
                        </p>
                    );
                })}
                <p className="mt-[0.7cqw] font-semibold">Quiz: Thursday, 9 AM</p>
            </div>
        </div>
    );
}

export default function LaptopDesktop() {
    const { beat, e, show } = useShowTime();
    const settled = show.settled;

    const at = (b: Beat) => reached(beat, b);
    // ms into the time-lapse (negative before it).
    const lt = e < 0 ? -1 : e - BEATS.lapse;
    const lapsing = at("lapse");

    // Before Pawse: the idle scene, frozen where it was once the pointer heads for the dock.
    const idle = useIdleScene(at("toDock") ? frozenIdle(show.playAt) : null, show.running);
    // The Clock timer counts down from when the show was armed (wrapping, never stuck at 0:00), and stops when Pawse opens.
    const plainLeft = PLAIN_FROM - (idle.sec % (PLAIN_FROM - 60));

    // The tabs still open; the leftmost is the one showing.
    const open = TABS.filter((_, i) => !(lt >= closedAt(i)));
    const w = tabWidth(open.length);
    const showing = lapsing || settled ? TABS.indexOf(open[0]) : at("leap") ? preLapseShow(e, show.playAt) : idle.show;
    const tab = TABS[showing];
    const hovered = !at("toDock") ? idle.hover : undefined;

    // The screen pushes in on the dock while the pointer goes for Pawse, and eases back out as it opens.
    const pushed = at("toDock") && !at("leap") && !settled;
    const hovering = at("hover") && !at("leap");
    // Pawse is the front app once it opens.
    const pawseFront = at("leap");
    const lapse = between(e, "lapse", "done");
    const minutes = 42 + Math.round(50 * lapse);
    const time = `${7 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} PM`;
    const page = 3 + Math.round(9 * span(lt, LAPSE.reviewer));
    const ticked = (t: number) => t < 0 || lt >= t;

    // Pawse's notification: only for a visitor who stayed and watched the timer reach
    // 00:00. The clock only runs while the laptop is landed and in view, so reaching
    // `done` was watched; once they look away while it shows (scroll off, lift the
    // laptop), it's gone for the visit, not replayed on their return (Replay resets it).
    const away = !show.visible || !show.landed;
    const noticeTime = e >= BEATS.done && e < BEATS.done + NOTICE_MS && !settled;
    const [noticeLost, setNoticeLost] = useState(false);
    if (noticeTime && away && !noticeLost) setNoticeLost(true);
    if (!at("done") && noticeLost) setNoticeLost(false);
    const noticeOn = noticeTime && !away && !noticeLost;

    let content: React.ReactNode;
    if (showing === 0) content = <ReviewerPage page={page} speed={settled ? "still" : lapsing ? "fast" : "slow"} />;
    else if (tab.icon === "slides") content = LECTURE_PAGE;
    else if (tab.icon === "video") content = VIDEO_PAGE;
    else if (tab.icon === "doc") content = <DocPage p={span(lt, LAPSE.typing)} settled={settled} />;
    else if (tab.icon === "search") content = SEARCH_PAGE;
    else if (tab.icon === "mail") content = MAIL_PAGE;
    else if (tab.icon === "cards") content = <CardsPage clicks={cardClicks(lt)} />;
    else if (tab.icon === "lms") content = <AssignmentPage sent={lt >= SENT_AT} still={settled} />;
    else content = PAST_EXAM;

    return (
        <div
            role="img"
            aria-label="A laptop desktop mid-study: a browser crowded with tabs, a notes checklist with two items done and a plain timer. The pointer opens PAWSE from the dock; then the session time-lapses as each task is finished and its tab closed, until every item is ticked and the assignment is submitted."
            className={`@container absolute inset-0 isolate overflow-hidden select-none font-sans text-[#1D1D1F] ${show.userPaused ? "lp-paused" : ""}`}
        >
            {/* Everything on screen, so it can push in on the dock (origin: Pawse's icon, AT_PAWSE) */}
            <div
                className="absolute inset-0 origin-[66.2%_93.6%] transition-transform duration-[900ms] ease-[cubic-bezier(.45,0,.25,1)] bg-cover bg-center"
                style={{ transform: pushed ? "scale(1.45)" : "none", backgroundImage: WALLPAPER_BG }}
            >
                {/* Menu bar: the front app's name and menus */}
                <div className="absolute inset-x-0 top-0 z-[3] h-[2.8cqw] flex items-center justify-between px-[1.6cqw] bg-white/40 backdrop-blur-[1.6cqw] backdrop-saturate-[1.8] text-[1.2cqw] leading-none">
                    <span className="flex items-center gap-[1.7cqw]">
                        <span className="w-[1.2cqw] h-[1.2cqw] rounded-full bg-[#1D1D1F]" />
                        <span className="font-bold">{pawseFront ? "Pawse" : "Browser"}</span>
                        {(pawseFront ? PAWSE_MENUS : BROWSER_MENUS).map((m) => (
                            <span key={m}>{m}</span>
                        ))}
                    </span>
                    <span className="flex items-center gap-[1.5cqw]">
                        {MENU_ICONS}
                        <span className="font-medium tabular-nums">Fri Nov 29&nbsp;&nbsp;{time}</span>
                    </span>
                </div>

                {/* Browser (Safari-like): toolbar with the address centred, then the tab bar */}
                <div className="absolute left-[2.2cqw] top-[4.4cqw] z-[1] w-[63cqw] h-[47.5cqw] rounded-[1.1cqw] overflow-hidden bg-[#F6F6F6]/55 backdrop-blur-[2cqw] backdrop-saturate-[1.8] shadow-[0_1.6cqw_4cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12)] flex flex-col">
                    <div className="relative h-[4.2cqw] shrink-0 flex items-center gap-[1.3cqw] px-[1.4cqw] bg-white/30 text-[#6E6E73]">
                        <Lights />
                        <Icon d={ICON.sidebar} size={1.45} />
                        <span className="flex gap-[0.9cqw]">
                            <Icon d={ICON.back} size={1.3} />
                            <Icon d={ICON.forward} size={1.3} color="#C7C7CC" />
                        </span>
                        <span className="mx-auto flex items-center justify-center gap-[0.6cqw] w-[26cqw] h-[2.5cqw] rounded-[0.7cqw] bg-black/[0.06] shadow-[inset_0_0_0_0.06cqw_rgb(255_255_255/0.5)] text-[1.1cqw] text-[#1D1D1F]">
                            <Icon d={ICON.lock} size={0.95} color="#6E6E73" />
                            {tab.host}
                        </span>
                        <span className="flex gap-[1.1cqw]">
                            <Icon d={ICON.share} size={1.35} />
                            <Icon d={ICON.plus} size={1.35} />
                            <Icon d={ICON.tabs} size={1.35} />
                        </span>
                    </div>
                    {/* Tab bar: tabs share it equally; crowded, their names don't fit */}
                    <div className="relative h-[2.8cqw] shrink-0 bg-black/[0.07] border-y-[0.08cqw] border-black/[0.08]">
                        <div className="absolute top-0 bottom-0" style={{ left: `${TAB_X - BROWSER_X}cqw`, width: `${TAB_ROOM}cqw` }}>
                            {TABS.map((t, i) => {
                                const slot = open.indexOf(t);
                                const isOpen = slot >= 0;
                                const active = i === showing;
                                return (
                                    <span
                                        key={t.title}
                                        className={`absolute top-[0.25cqw] bottom-[0.25cqw] flex items-center justify-center gap-[0.5cqw] overflow-hidden rounded-[0.5cqw] px-[0.7cqw] text-[1cqw] leading-none transition-[left,width,opacity] duration-200 ease-out ${active ? "pl-[2cqw] bg-white/70 shadow-[0_0.05cqw_0.2cqw_rgb(0_0_0/0.15)] text-[#1D1D1F]" : hovered === i ? "bg-black/[0.08] text-[#3C3C43]" : "text-[#3C3C43]"} ${isOpen ? "" : "opacity-0"}`}
                                        style={{ left: `${Math.max(slot, 0) * w}cqw`, width: isOpen ? `${w - 0.2}cqw` : 0 }}
                                    >
                                        {active && <span className="absolute left-[0.6cqw] text-[1.1cqw] text-[#6E6E73]">×</span>}
                                        <Favicon kind={t.icon} size={1.2} />
                                        <span className="min-w-0 truncate">{t.title}</span>
                                    </span>
                                );
                            })}
                        </div>
                    </div>
                    {/* The page */}
                    <div className="relative flex-1 min-h-0 overflow-hidden bg-white">{content}</div>
                </div>

                <NotesWindow ticked={ticked} settled={settled} />

                {/* Pawse's small timer (Timer Only) takes the Clock timer's place once it opens */}
                <ScaledTimer
                    mode="timer"
                    seconds={settled ? 0 : Math.ceil(pawseLeft(e))}
                    fish={at("done") ? 1 : 0}
                    animate={!settled}
                    className={`absolute left-[71cqw] top-[43cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45)] transition-[opacity,transform] duration-500 ${at("leap") ? "" : "opacity-0 scale-90"}`}
                />
                <ClockTimer left={plainLeft} gone={at("leap")} />

                {/* Dock, centred (AT_PAWSE is measured from these sizes) */}
                <div className="absolute left-[24.25cqw] bottom-[1cqw] z-[4] h-[6cqw] flex items-center gap-[1cqw] px-[0.8cqw] rounded-[1.6cqw] bg-white/35 backdrop-blur-[1.6cqw] backdrop-saturate-[1.8] shadow-[0_0.5cqw_2cqw_rgb(15_30_60/0.25),inset_0_0_0_0.08cqw_rgb(255_255_255/0.55),inset_0_0.08cqw_0_rgb(255_255_255/0.7)]">
                    {dockApps(!at("leap"))}
                    <span className="w-[0.15cqw] h-[4cqw] shrink-0 bg-black/15" />
                    {/* Pawse: grows under the pointer (like a dock magnifying) with its name above,
                        presses on the click and hops three times as it launches. The name rides
                        with the icon (the same lift as the icon's top, on the same curve, and the
                        same hops), so the grown icon never covers it. */}
                    <span className="relative">
                        <span
                            className={`absolute left-1/2 bottom-[calc(100%+1.2cqw)] z-[1] transition-[translate,opacity] duration-300 ease-[cubic-bezier(.3,1.4,.6,1)] ${hovering ? "-translate-y-[2.34cqw]" : "opacity-0"}`}
                        >
                            <span
                                className={`block -translate-x-1/2 whitespace-nowrap rounded-[0.6cqw] bg-[#2C2C2E]/55 backdrop-blur-[1cqw] backdrop-saturate-150 px-[0.9cqw] py-[0.45cqw] text-[1.15cqw] font-medium leading-none text-white shadow-[0_0.2cqw_0.6cqw_rgb(0_0_0/0.2),inset_0_0_0_0.06cqw_rgb(255_255_255/0.18)] ${at("open") && !settled ? "lp-label-launch" : ""}`}
                            >
                                Pawse
                            </span>
                        </span>
                        <span className={`block origin-bottom transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.6,1)] ${hovering ? "-translate-y-[0.8cqw] scale-[1.35]" : ""}`}>
                            {/* Its launch hops (flinging out the cats) and the dips catching them back
                                are played on this wrapper by laptop-popouts, so they match the cats */}
                            <span data-lp-dock-hop className="block origin-bottom">
                                <span
                                    data-lp-dock-icon
                                    className="relative block w-[4.4cqw] h-[4.4cqw] rounded-[1.05cqw] bg-[url(/app/app-icon.png)] bg-cover [image-rendering:pixelated] shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.18)]"
                                />
                            </span>
                        </span>
                        <RunningDot on={at("open")} />
                    </span>
                    <span className="w-[0.15cqw] h-[4cqw] shrink-0 bg-black/15" />
                    {TRASH}
                </div>

                {/* The pointer: wanders while studying slowly, opens Pawse, then races through the tasks */}
                <ScreenPointer playAt={show.mode === "play" ? show.playAt : null} running={show.running} off={settled || at("done")} />

                {/* Pawse's notification as the session ends */}
                <SessionNotice on={noticeOn} />
            </div>
        </div>
    );
}

/* The parts that never change, made once (the screen re-renders often during the time-lapse). */
const BROWSER_MENUS = ["File", "Edit", "View", "History", "Bookmarks", "Window", "Help"];
const PAWSE_MENUS = ["File", "Edit", "View", "Window", "Help"];

const MENU_ICONS = (
    <>
        {/* Wi-Fi */}
        <svg viewBox="0 0 16 12" className="w-[1.5cqw] h-auto" aria-hidden="true">
            <path d="M8 11.2 5.6 8.6a3.4 3.4 0 0 1 4.8 0zM3.6 6.6a6.2 6.2 0 0 1 8.8 0l-1.3 1.3a4.4 4.4 0 0 0-6.2 0zM1.3 4.3a9.5 9.5 0 0 1 13.4 0l-1.3 1.3a7.7 7.7 0 0 0-10.8 0z" fill="#1D1D1F" />
        </svg>
        {/* Battery */}
        <span className="relative w-[2.3cqw] h-[1.1cqw] rounded-[0.3cqw] border-[0.12cqw] border-[#1D1D1F]/70 p-[0.12cqw]">
            <span className="block h-full w-[72%] rounded-[0.12cqw] bg-[#1D1D1F]" />
            <span className="absolute -right-[0.35cqw] top-1/2 -translate-y-1/2 w-[0.18cqw] h-[0.45cqw] rounded-r-full bg-[#1D1D1F]/70" />
        </span>
        {/* Search */}
        <svg viewBox="0 0 12 12" className="w-[1.15cqw] h-auto" aria-hidden="true">
            <circle cx="5" cy="5" r="3.6" fill="none" stroke="#1D1D1F" strokeWidth="1.4" />
            <path d="m7.7 7.7 3 3" stroke="#1D1D1F" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        {/* Control centre: two toggles */}
        <svg viewBox="0 0 14 12" className="w-[1.3cqw] h-auto" aria-hidden="true">
            <rect x="1" y="1" width="12" height="4" rx="2" fill="none" stroke="#1D1D1F" strokeWidth="1.2" />
            <circle cx="10.5" cy="3" r="1.2" fill="#1D1D1F" />
            <rect x="1" y="7" width="12" height="4" rx="2" fill="none" stroke="#1D1D1F" strokeWidth="1.2" />
            <circle cx="3.5" cy="9" r="1.2" fill="#1D1D1F" />
        </svg>
    </>
);

/** The Trash: a wire-mesh bin. */
const TRASH = (
    <span className="relative block w-[4.4cqw] h-[4.4cqw] shrink-0">
        <span className="absolute left-[18%] right-[18%] top-[6%] h-[10%] rounded-[0.2cqw] bg-[linear-gradient(180deg,#F2F3F5,#C9CDD3)] shadow-[0_0.1cqw_0.2cqw_rgb(0_0_0/0.2)]" />
        <span className="absolute left-[22%] right-[22%] top-[18%] bottom-[4%] rounded-b-[0.5cqw] bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.85)_0_0.14cqw,transparent_0.14cqw_0.55cqw),linear-gradient(180deg,rgb(225_229_235/0.75),rgb(180_188_198/0.75))] shadow-[inset_0_0_0_0.08cqw_rgb(120_128_140/0.5)]" />
    </span>
);

/** The dock's apps; Clock's running dot goes once Pawse takes over from its timer (`clockOpen` false). */
const dockApps = (clockOpen: boolean) =>
    (["files", "browser", "notes", "calendar", "music", "clock", "settings"] as const).map((app) => (
        <span key={app} className="relative">
            <DockIcon app={app} />
            {(app === "browser" || app === "notes") && <RunningDot />}
            {app === "clock" && <RunningDot on={clockOpen} />}
        </span>
    ));
