"use client";

import { useState } from "react";
import { BEATS, between, clock, reached, useSeconds, useShowTime, type Beat } from "./laptop-show";
import ScaledTimer from "./scaled-timer";

/**
 * What's on the visitor's laptop in the hero: a real-looking desktop mid-study,
 * told as before / after.
 *
 * Before (the plain timer): a browser so crowded with tabs that their names don't
 * fit, a reviewer PDF creeping by, the cursor hopping between tabs, a Notes
 * checklist with only two items done.
 *
 * Then the cursor opens Pawse from the dock (laptop-show): the screen pushes in on
 * the dock, the icon grows under the cursor, presses, pulses a ring and bounces,
 * Void leaps out (laptop-popouts) and Pawse's small timer takes the plain timer's
 * place.
 *
 * After (Pawse): the session plays as a time-lapse. The cursor races through the
 * tabs one task at a time: the reviewer's pages fly by, then the ETC diagram gets
 * drawn, the flashcards flip, the lab report is submitted. Each finished task
 * closes its tab (with the reference tabs it needed), ticks its line in Notes, and
 * the tab strip clears until the names fit again. It ends on one tab, the
 * submitted lab report: a tidy browser, not an empty one.
 *
 * Generic on purpose (no real OS or brand marks). Sized in container-query units
 * (cqw) of the screen (100 × 62.5), so it scales like a screenshot. Everything is
 * worked out from the show's clock (e), so a reduced-motion visitor (settled) sees
 * the finished screen. Exposed to assistive tech as one labelled image.
 */

type Kind = "pdf" | "slides" | "cards" | "video" | "draw" | "search" | "lms";
type Tab = { title: string; url: string; icon: Kind; close: number };

/**
 * The browser's tabs, left to right. `close` is when the time-lapse closes the tab
 * (ms into it). They close from the left, so the open tab is always the leftmost:
 * closing it opens its neighbour, as a browser does.
 */
const TABS: Tab[] = [
    { title: "Bio Reviewer – Unit 3.pdf", url: "lms.university.edu/bio101/unit-3/reviewer.pdf", icon: "pdf", close: 1400 },
    { title: "Lecture 7: Cellular Respiration", url: "lms.university.edu/bio101/lectures/7", icon: "slides", close: 1650 },
    { title: "Krebs Cycle, Explained", url: "videos.example/watch?v=krebs-cycle", icon: "video", close: 1900 },
    { title: "ETC Diagram – Whiteboard", url: "board.example/b/etc-diagram", icon: "draw", close: 3300 },
    { title: "electron transport chain – Search", url: "search.example/?q=electron+transport+chain", icon: "search", close: 3550 },
    { title: "Flashcards · Bio 101", url: "cards.example/sets/bio-101-unit-3", icon: "cards", close: 4900 },
    { title: "Past Exam 2023.pdf", url: "lms.university.edu/bio101/past-exams/2023.pdf", icon: "pdf", close: 5150 },
    { title: "lo-fi beats to study to", url: "videos.example/watch?v=lofi-study", icon: "video", close: 5400 },
    { title: "Lab Report 3 – Submit", url: "lms.university.edu/bio101/assignments/lab-3", icon: "lms", close: Infinity },
];

/** When each task's work runs (ms into the time-lapse), between the tab closes. */
const WORK = {
    reviewer: [0, 1150],
    diagram: [1950, 3050],
    cards: [3600, 4650],
    submit: 5850,
} as const;

// The checklist: the first two are done already; the rest tick off as each task's tab closes (ms into the time-lapse).
const CHECKLIST: { item: string; at: number }[] = [
    { item: "Glycolysis (cytoplasm)", at: -1 },
    { item: "ATP totals for each stage", at: -1 },
    { item: "Finish the Unit 3 reviewer", at: TABS[0].close },
    { item: "Draw the ETC diagram", at: TABS[3].close },
    { item: "Flashcards, round 2", at: TABS[5].close },
    { item: "Submit lab report 3", at: WORK.submit },
];

/*
 * Where things sit on the screen (cqw), for the cursor to aim at. The browser's
 * box is at (2.2, 4.4); its tab region starts after the window controls, at
 * TAB_X, and is TAB_ROOM wide; tabs share it equally, up to TAB_MAX each. The
 * page below the toolbar starts at PAGE_Y.
 */
const BROWSER_X = 2.2;
const TAB_X = 9.4;
const TAB_ROOM = 51;
const TAB_MAX = 18;
const TAB_Y = 7;
const PAGE_Y = 12.2;
const tabWidth = (open: number) => Math.min(TAB_ROOM / Math.max(open, 1), TAB_MAX);
/** The close button (×) of the leftmost tab, with `open` tabs open. */
const closeAt = (open: number) => ({ x: TAB_X + tabWidth(open) - 1.15, y: TAB_Y });

// Pawse's dock icon, where the cursor clicks (its centre in the screen's cqw; see the dock below).
const AT_PAWSE = { x: 69.4, y: 58.3 };
const READING = { x: 33, y: 33 };

// The whiteboard's boxes (in the page's cqw): the ETC's four complexes, left to right.
const BOXES = [5.5, 19.5, 33.5, 47.5];
const BOX_Y = 11;
const BOX_W = 10;
const BOX_H = 7;
// Where the flashcards' Next button and the lab report's Submit button sit (screen cqw).
const AT_NEXT = { x: BROWSER_X + 31.5, y: PAGE_Y + 30.6 };
const AT_SUBMIT = { x: BROWSER_X + 10, y: PAGE_Y + 27.8 };

const CARD_FLIPS = 6;

type Way = { t: number; x: number; y: number; click?: boolean };

/** The cursor's path through the time-lapse (ms into it): where it is from each time on, and its clicks. */
const LAPSE_PATH: Way[] = (() => {
    const way: Way[] = [
        // Scrolling the reviewer, fast.
        { t: 0, ...READING },
        { t: 500, x: READING.x + 1.5, y: READING.y + 1.5 },
    ];
    TABS.forEach((tab, i) => {
        if (!Number.isFinite(tab.close)) return;
        // Over to the leftmost tab's ×, then a click as it closes.
        way.push({ t: tab.close - 220, ...closeAt(TABS.length - i) }, { t: tab.close - 70, ...closeAt(TABS.length - i), click: true });
        if (i === 2) {
            // The whiteboard: the pen goes round each box in turn.
            const [from, to] = WORK.diagram;
            BOXES.forEach((x, b) => way.push({ t: from + ((to - from) * b) / BOXES.length, x: BROWSER_X + x + BOX_W / 2, y: PAGE_Y + BOX_Y + BOX_H }));
            way.push({ t: to - 120, x: BROWSER_X + 40, y: PAGE_Y + 27 });
        }
        if (i === 4) {
            // The flashcards: Next, again and again.
            const [from, to] = WORK.cards;
            way.push({ t: tab.close + 60, ...AT_NEXT });
            for (let f = 1; f <= CARD_FLIPS; f++) way.push({ t: from + ((to - from) * f) / (CARD_FLIPS + 1), ...AT_NEXT, click: true });
        }
        if (i === 7) {
            // The lab report: the file is attached; Submit.
            way.push({ t: tab.close + 200, ...AT_SUBMIT }, { t: WORK.submit - 70, ...AT_SUBMIT, click: true });
        }
    });
    return way.sort((a, b) => a.t - b.t);
})();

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

function Favicon({ kind }: { kind: Kind }) {
    const base = "w-[1.35cqw] h-[1.35cqw] shrink-0 rounded-[0.25cqw] flex items-center justify-center text-white font-bold text-[0.62cqw] leading-none";
    switch (kind) {
        case "pdf":
            return <span className={`${base} bg-[#E5483B]`}>PDF</span>;
        case "slides":
            return <span className={`${base} bg-[#F4B400]`}><span className="w-[0.75cqw] h-[0.5cqw] rounded-[0.08cqw] bg-white" /></span>;
        case "cards":
            return <span className={`${base} bg-[#7B61FF]`}><span className="w-[0.55cqw] h-[0.75cqw] rounded-[0.1cqw] bg-white" /></span>;
        case "draw":
            return <span className={`${base} bg-[#14A38B]`}><span className="w-[0.8cqw] h-[0.18cqw] rounded-full bg-white -rotate-45" /></span>;
        case "search":
            return (
                <span className={`${base} bg-white shadow-[inset_0_0_0_0.08cqw_#C9CDD2]`}>
                    <span className="w-[0.6cqw] h-[0.6cqw] rounded-full border-[0.15cqw] border-[#3B82F6]" />
                </span>
            );
        case "lms":
            return <span className={`${base} bg-[#2E7D5B]`}><span className="w-[0.8cqw] h-[0.35cqw] bg-white [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]" /></span>;
        default:
            return (
                <span className={`${base} bg-[#E62117]`}>
                    <span className="w-0 h-0 border-y-[0.3cqw] border-y-transparent border-l-[0.5cqw] border-l-white ml-[0.1cqw]" />
                </span>
            );
    }
}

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


const SESSION = 50 * 60;
const BREAK = 10 * 60;

/** Seconds left on Pawse's clock, `e` ms into the show: a session that races to 0, then the break. */
function pawseLeft(e: number) {
    const raced = SESSION - (BEATS.lapse - BEATS.leap) / 1000;
    if (e < BEATS.lapse) return SESSION - Math.max(0, e - BEATS.leap) / 1000;
    if (e < BEATS.done) return raced * (1 - between(e, "lapse", "done"));
    return BREAK - (e - BEATS.done) / 1000;
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const span = (t: number, [from, to]: readonly [number, number]) => clamp01((t - from) / (to - from));
const tabCentre = (i: number, open: number) => ({ x: TAB_X + (i + 0.5) * tabWidth(open), y: TAB_Y });

/**
 * Before Pawse: one step a second, round and round. Reading slowly, wandering up
 * to tabs it can't read, clicking off to a video and back. `tab` is the tab
 * hovered; `show` the tab open from that step on.
 */
const IDLE: { x: number; y: number; tab?: number; click?: boolean; show?: number }[] = [
    { x: 33, y: 31 },
    { x: 34.5, y: 32.5 },
    { x: 35.5, y: 33.5 },
    { ...tabCentre(3, TABS.length), tab: 3 },
    { ...tabCentre(5, TABS.length), tab: 5 },
    { ...tabCentre(2, TABS.length), tab: 2, click: true, show: 2 },
    { x: 40, y: 30, show: 2 },
    { x: 41, y: 31.5, show: 2 },
    { ...tabCentre(0, TABS.length), tab: 0, click: true },
    { x: 32, y: 30 },
    { x: 33, y: 32 },
    { x: 34, y: 31 },
];

/** The reviewer: pages (two alike, so the scroll loops) creeping by, or flying by in the time-lapse. */
function ReviewerPage({ page, speed }: { page: number; speed: "slow" | "fast" | "still" }) {
    const sheet = (
        <div className="h-[40cqw] mb-[2cqw] bg-white px-[3.4cqw] pt-[2.8cqw] shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.4)] text-[1.18cqw] leading-[1.55] text-[#2A2A2A] overflow-hidden">
            <p className="text-[0.85cqw] font-semibold tracking-[0.12em] text-[#8A8F98]">UNIT 3 REVIEWER</p>
            <p className="mt-[0.3cqw] text-[2.1cqw] font-bold leading-tight text-[#1D2433]">Cellular Respiration</p>
            <p className="mt-[0.8cqw]">Cells break glucose down to make ATP, in three stages.</p>
            <p className="mt-[1.2cqw] text-[1.4cqw] font-bold text-[#1D2433]">1&nbsp;&nbsp;Glycolysis</p>
            <p>• Happens in the cytoplasm; no oxygen needed.</p>
            <p>
                • <mark className="bg-[#FFF176] text-inherit px-[0.15cqw]">1 glucose → 2 pyruvate, net 2 ATP + 2 NADH.</mark>
            </p>
            <p className="mt-[1cqw] text-[1.4cqw] font-bold text-[#1D2433]">2&nbsp;&nbsp;Krebs cycle</p>
            <p>• In the mitochondrial matrix.</p>
            <p>• Each turn: 3 NADH, 1 FADH₂ and 1 ATP.</p>
            <p className="mt-[1cqw] text-[1.4cqw] font-bold text-[#1D2433]">3&nbsp;&nbsp;Electron transport chain</p>
            <p>
                • <mark className="bg-[#FFF176] text-inherit px-[0.15cqw]">O₂ is the final electron acceptor.</mark>
            </p>
            <p>• Makes most of the ATP, about 34.</p>
        </div>
    );
    return (
        <div className="absolute inset-0 bg-[#525659] overflow-hidden">
            <div className="absolute left-1/2 -translate-x-1/2 top-[4.4cqw] w-[40cqw]">
                <div className={speed === "still" ? "" : `lp-pages ${speed === "fast" ? "is-fast" : ""}`}>
                    {sheet}
                    {sheet}
                </div>
            </div>
            <div className="absolute inset-x-0 top-0 h-[3cqw] flex items-center justify-between px-[1.6cqw] bg-[#323639] text-[1cqw] text-[#E8EAED]">
                <span className="truncate">Bio Reviewer – Unit 3.pdf</span>
                <span className="flex items-center gap-[1.4cqw]">
                    <span>
                        <span className="px-[0.5cqw] py-[0.2cqw] bg-[#191B1C] rounded-[0.2cqw] tabular-nums">{page}</span> / 12
                    </span>
                    <span>–&nbsp;&nbsp;100%&nbsp;&nbsp;+</span>
                </span>
            </div>
        </div>
    );
}

/** The ETC diagram on a whiteboard, drawn stroke by stroke as `p` goes 0 → 1. */
function WhiteboardPage({ p }: { p: number }) {
    // Eight strokes in turn: box, arrow, box, arrow, box, arrow, box, then the end labels.
    const stroke = (k: number) => clamp01(p * 8 - k);
    const ink = "#1F6FB2";
    return (
        <div className="absolute inset-0 bg-[#FBFBF8] bg-[radial-gradient(#DADBD5_0.12cqw,transparent_0.13cqw)] bg-[length:2cqw_2cqw]">
            <svg viewBox="0 0 63 39.7" className="absolute inset-0 w-full h-full" aria-hidden="true">
                <text x="5.5" y="6.5" fontSize="2" fontWeight="700" fill="#1D2433">Electron transport chain</text>
                {BOXES.map((x, b) => {
                    const s = stroke(b * 2);
                    const a = stroke(b * 2 + 1);
                    return (
                        <g key={x}>
                            <rect x={x} y={BOX_Y} width={BOX_W} height={BOX_H} rx="1" fill={s >= 1 ? "#E6F1FB" : "none"} stroke={ink} strokeWidth="0.35" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - s} />
                            {s >= 1 && (
                                <text x={x + BOX_W / 2} y={BOX_Y + BOX_H / 2 + 0.7} textAnchor="middle" fontSize="2" fontWeight="700" fill={ink}>
                                    {["I", "II", "III", "IV"][b]}
                                </text>
                            )}
                            {b < 3 && (
                                <path d={`M${x + BOX_W + 0.6} ${BOX_Y + BOX_H / 2}h2.6m-1 -1 1 1 -1 1`} fill="none" stroke={ink} strokeWidth="0.35" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - a} />
                            )}
                        </g>
                    );
                })}
                <g opacity={stroke(7)}>
                    <text x={BOXES[3] + BOX_W / 2} y={BOX_Y + BOX_H + 3.4} textAnchor="middle" fontSize="1.6" fill="#1D2433">O₂ → H₂O</text>
                    <text x="5.5" y={BOX_Y + BOX_H + 7.5} fontSize="1.6" fill="#1D2433">e⁻ flow → H⁺ pumped → ATP synthase</text>
                    <rect x="5.5" y={BOX_Y + BOX_H + 10} width="12" height="3.6" rx="1.8" fill="#FFF176" />
                    <text x="11.5" y={BOX_Y + BOX_H + 12.4} textAnchor="middle" fontSize="1.6" fontWeight="700" fill="#1D2433">≈ 34 ATP</text>
                </g>
            </svg>
        </div>
    );
}

const CARDS = [
    "Where does glycolysis happen?",
    "Net ATP from glycolysis?",
    "Where is the Krebs cycle?",
    "NADH per Krebs turn?",
    "Final electron acceptor?",
    "ATP from the ETC?",
    "What does ATP synthase use?",
];

/** Flashcards, flipped through: `flip` cards done of CARD_FLIPS. */
function CardsPage({ flip }: { flip: number }) {
    return (
        <div className="absolute inset-0 bg-[#F3F0FF]">
            <p className="absolute left-[4cqw] top-[2.2cqw] text-[1.3cqw] font-semibold text-[#4B3BB5]">Bio 101 · Unit 3</p>
            <p className="absolute right-[4cqw] top-[2.2cqw] text-[1.2cqw] tabular-nums text-[#6B6880]">{1 + Math.round((19 * flip) / CARD_FLIPS)} / 20</p>
            <div key={flip} className="lp-flip absolute left-[16.5cqw] top-[6cqw] w-[30cqw] h-[20cqw] rounded-[1.2cqw] bg-white shadow-[0_0.5cqw_1.6cqw_rgb(60_40_160/0.18)] flex items-center justify-center px-[2.4cqw] text-center text-[1.9cqw] font-semibold leading-snug text-[#1D2433]">
                {CARDS[flip % CARDS.length]}
            </div>
            <span className="absolute left-[25.5cqw] top-[29cqw] w-[12cqw] h-[3.2cqw] rounded-full bg-[#7B61FF] text-white text-[1.2cqw] font-semibold flex items-center justify-center">Next →</span>
        </div>
    );
}

/** The lab report's submission page; `sent` once Submit is clicked. */
function LabReportPage({ sent }: { sent: boolean }) {
    return (
        <div className="absolute inset-0 bg-white px-[4cqw] pt-[2.6cqw] text-[#1D2433]">
            <p className="text-[1cqw] text-[#6B7280]">Bio 101 › Assignments</p>
            <p className="mt-[0.6cqw] text-[2.1cqw] font-bold leading-tight">Lab Report 3: Cellular Respiration</p>
            <p className="mt-[0.5cqw] text-[1.1cqw] text-[#6B7280]">Due Fri, Nov 29 at 11:59 PM · 20 points</p>
            <div className="mt-[2cqw] h-[0.08cqw] bg-[#E5E7EB]" />
            <p className="mt-[1.6cqw] text-[1.15cqw] font-semibold">Your file</p>
            <span className="mt-[0.7cqw] inline-flex items-center gap-[0.7cqw] rounded-[0.6cqw] border-[0.1cqw] border-[#D1D5DB] px-[1cqw] py-[0.6cqw] text-[1.1cqw]">
                <Favicon kind="pdf" />
                lab-report-3.pdf
                <span className="text-[#6B7280]">1.2 MB</span>
            </span>
            <span
                className={`absolute left-[4cqw] top-[25.8cqw] w-[12cqw] h-[4cqw] rounded-[0.7cqw] flex items-center justify-center gap-[0.5cqw] text-[1.25cqw] font-semibold text-white transition-colors duration-200 ${sent ? "bg-[#2E7D5B]" : "bg-[#1F6FB2]"}`}
            >
                {sent ? "Submitted ✓" : "Submit"}
            </span>
            <p className={`absolute left-[17.5cqw] top-[27cqw] text-[1.15cqw] font-medium text-[#2E7D5B] transition-opacity duration-300 ${sent ? "" : "opacity-0"}`}>Turned in on time. Nice work!</p>
        </div>
    );
}

/** The tabs that only flash by (closed as soon as they open), or are clicked off to before Pawse. */
function GlancePage({ tab }: { tab: Tab }) {
    if (tab.icon === "video") {
        return (
            <div className="absolute inset-0 bg-[#0F0F0F] px-[5cqw] pt-[2.4cqw]">
                <div className="relative h-[27cqw] rounded-[0.8cqw] bg-[linear-gradient(135deg,#2B3A55,#5B4B8A)] flex items-center justify-center">
                    <span className="w-[6cqw] h-[4.2cqw] rounded-[1.2cqw] bg-[#E62117] flex items-center justify-center">
                        <span className="w-0 h-0 border-y-[0.9cqw] border-y-transparent border-l-[1.5cqw] border-l-white ml-[0.3cqw]" />
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-[0.4cqw] bg-white/25">
                        <span className="block h-full w-[38%] bg-[#E62117]" />
                    </span>
                </div>
                <p className="mt-[1.2cqw] text-[1.5cqw] font-semibold text-white">{tab.title}</p>
                <p className="mt-[0.3cqw] text-[1cqw] text-[#AAAAAA]">1.2M views · Up next: 12 more videos</p>
            </div>
        );
    }
    if (tab.icon === "slides") {
        return (
            <div className="absolute inset-0 bg-[#E8EAED] flex items-center justify-center">
                <div className="w-[46cqw] h-[26cqw] bg-white shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.2)] px-[3.5cqw] pt-[6cqw]">
                    <span className="block w-[6cqw] h-[0.6cqw] bg-[#F4B400]" />
                    <p className="mt-[1cqw] text-[1.2cqw] text-[#5F6368]">Lecture 7</p>
                    <p className="text-[2.6cqw] font-bold leading-tight text-[#1D2433]">Cellular Respiration</p>
                </div>
            </div>
        );
    }
    if (tab.icon === "search") {
        return (
            <div className="absolute inset-0 bg-white px-[5cqw] pt-[2.4cqw]">
                <span className="flex items-center w-[34cqw] h-[3.2cqw] rounded-full px-[1.4cqw] shadow-[0_0.1cqw_0.5cqw_rgb(0_0_0/0.2)] text-[1.15cqw] text-[#202124]">electron transport chain</span>
                {[0, 1, 2].map((r) => (
                    <div key={r} className="mt-[2cqw]">
                        <span className="block w-[22cqw] h-[1.1cqw] rounded-[0.2cqw] bg-[#1A0DAB]/70" />
                        <span className="mt-[0.6cqw] block w-[40cqw] h-[0.7cqw] rounded-[0.2cqw] bg-[#D2D5D9]" />
                        <span className="mt-[0.4cqw] block w-[32cqw] h-[0.7cqw] rounded-[0.2cqw] bg-[#D2D5D9]" />
                    </div>
                ))}
            </div>
        );
    }
    // The past exam.
    return (
        <div className="absolute inset-0 bg-[#525659]">
            <div className="absolute left-1/2 -translate-x-1/2 top-[2cqw] w-[40cqw] h-[40cqw] bg-white px-[3.4cqw] pt-[2.8cqw] text-[1.15cqw] text-[#2A2A2A]">
                <p className="text-[0.85cqw] font-semibold tracking-[0.12em] text-[#8A8F98]">BIO 101 · MIDTERM 2023</p>
                <p className="mt-[1cqw]">1. Name the three stages of cellular respiration.</p>
                <p className="mt-[1cqw]">2. Where does the Krebs cycle take place?</p>
                <p className="mt-[1cqw]">3. Why is oxygen needed for the ETC?</p>
            </div>
        </div>
    );
}

export default function LaptopDesktop() {
    const { beat, e, start, settled } = useShowTime();
    const [loaded] = useState(() => (typeof performance === "undefined" ? 0 : performance.now()));
    const elapsed = useSeconds(loaded);

    const at = (b: Beat) => reached(beat, b);
    // ms into the time-lapse (negative before it).
    const lt = e < 0 ? -1 : e - BEATS.lapse;
    const lapsing = at("lapse");

    // Before Pawse: the idle wander, frozen where it was once the cursor heads for the dock.
    const idleSec = at("toDock") ? Math.max(0, Math.floor((start + BEATS.toDock - loaded) / 1000)) : elapsed;
    const idle = IDLE[idleSec % IDLE.length];

    // The tabs still open; the leftmost is the one showing.
    const open = TABS.filter((t) => !(lt >= t.close));
    const w = tabWidth(open.length);
    const showing = at("leap") ? TABS.indexOf(open[0]) : (idle.show ?? 0);
    const tab = TABS[showing];
    const hovered = !at("toDock") ? idle.tab : undefined;

    // The cursor: where it is, and its latest click (remounted to replay it).
    let cursor: { x: number; y: number } = idle;
    let clickKey = "move";
    if (at("leap") && !lapsing) cursor = READING;
    else if (at("toDock") && !at("leap")) {
        cursor = AT_PAWSE;
        if (at("open")) clickKey = "dock";
    } else if (lapsing) {
        LAPSE_PATH.forEach((way, i) => {
            if (way.t > lt) return;
            cursor = way;
            if (way.click && lt - way.t < 300) clickKey = `lapse-${i}`;
        });
    } else if (idle.click) clickKey = `idle-${idleSec}`;

    // The screen pushes in on the dock while the cursor goes for Pawse, and eases back out as it opens.
    const pushed = at("toDock") && !at("leap") && !settled;
    const hovering = at("hover") && !at("leap");
    const lapse = between(e, "lapse", "done");
    const minutes = 42 + Math.round(50 * lapse);
    const time = `${7 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} PM`;
    const page = 3 + Math.round(9 * span(lt, WORK.reviewer));
    const flip = Math.min(Math.floor(span(lt, WORK.cards) * (CARD_FLIPS + 1)), CARD_FLIPS);
    const ticked = (t: number) => t < 0 || lt >= t;

    let content: React.ReactNode;
    if (showing === 0) content = <ReviewerPage page={page} speed={settled ? "still" : lapsing ? "fast" : "slow"} />;
    else if (tab.icon === "draw") content = <WhiteboardPage p={span(lt, WORK.diagram)} />;
    else if (tab.icon === "cards") content = <CardsPage flip={flip} />;
    else if (tab.icon === "lms") content = <LabReportPage sent={lt >= WORK.submit} />;
    else content = <GlancePage tab={tab} />;

    return (
        <div
            role="img"
            aria-label="A laptop desktop mid-study: a browser crowded with tabs, a notes checklist with two items done and a plain timer. The cursor opens PAWSE from the dock; then the session time-lapses as each task is finished and its tab closed, until every item is ticked and the lab report is submitted."
            className="@container absolute inset-0 overflow-hidden select-none font-sans text-[#1D1D1F]"
        >
            {/* Everything on screen, so it can push in on the dock (origin: Pawse's icon) */}
            <div
                className="absolute inset-0 origin-[69.4%_93.3%] transition-transform duration-[900ms] ease-[cubic-bezier(.45,0,.25,1)] bg-[radial-gradient(120%_60%_at_15%_105%,#5E8FB8_0%,#5E8FB8_38%,transparent_39%),radial-gradient(110%_55%_at_85%_110%,#7FA9CB_0%,#7FA9CB_42%,transparent_43%),radial-gradient(140%_70%_at_50%_120%,#A9C7E0_0%,#A9C7E0_50%,transparent_51%),linear-gradient(180deg,#9CC8EE_0%,#CFE3F4_45%,#F7DCC8_100%)]"
                style={{ transform: pushed ? "scale(1.45)" : "none" }}
            >
                {/* Menu bar */}
                <div className="absolute inset-x-0 top-0 z-[3] h-[2.8cqw] flex items-center justify-between px-[1.6cqw] bg-white/70 text-[1.2cqw] leading-none">
                    {MENU_LEFT}
                    <span className="flex items-center gap-[1.5cqw]">
                        {MENU_ICONS}
                        <span className="font-medium tabular-nums">Fri Nov 29&nbsp;&nbsp;{time}</span>
                    </span>
                </div>

                {/* Browser */}
                <div className="absolute left-[2.2cqw] top-[4.4cqw] z-[1] w-[63cqw] h-[47.5cqw] rounded-[1.1cqw] overflow-hidden bg-white shadow-[0_1.6cqw_4cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12)] flex flex-col">
                    {/* Tab strip: tabs share the room equally; crowded, their names don't fit */}
                    <div className="relative h-[4.2cqw] shrink-0 bg-[#DEE1E6]">
                        <span className="absolute left-[1.4cqw] top-1/2 -translate-y-1/2">
                            <Lights />
                        </span>
                        <div className="absolute top-0 bottom-0" style={{ left: `${TAB_X - BROWSER_X}cqw`, width: `${TAB_ROOM}cqw` }}>
                            {TABS.map((t, i) => {
                                const slot = open.indexOf(t);
                                const isOpen = slot >= 0;
                                const active = i === showing;
                                return (
                                    <span
                                        key={t.title}
                                        className={`absolute bottom-0 h-[3.2cqw] flex items-center gap-[0.5cqw] overflow-hidden px-[0.8cqw] text-[1.05cqw] leading-none transition-[left,width,opacity] duration-200 ease-out ${active ? "z-[1] bg-white rounded-t-[0.8cqw] text-[#1D1D1F]" : hovered === i ? "bg-white/50 rounded-t-[0.8cqw] text-[#4A4D52]" : "text-[#4A4D52]"} ${isOpen ? "" : "opacity-0"}`}
                                        style={{ left: `${Math.max(slot, 0) * w}cqw`, width: isOpen ? `${w}cqw` : 0 }}
                                    >
                                        <Favicon kind={t.icon} />
                                        <span className="flex-1 min-w-0 truncate">{t.title}</span>
                                        {(active || w > 8) && <span className="shrink-0 text-[1.1cqw] leading-none text-[#5F6368]">×</span>}
                                        {!active && slot > 0 && i - 1 !== showing && <span className="absolute left-0 top-[25%] h-[50%] w-[0.08cqw] bg-[#A9ADB3]" />}
                                    </span>
                                );
                            })}
                            <span className="absolute top-1/2 -translate-y-1/2 text-[1.6cqw] leading-none text-[#4A4D52] transition-[left] duration-200 ease-out" style={{ left: `${open.length * w + 0.6}cqw` }}>
                                +
                            </span>
                        </div>
                    </div>
                    {/* Toolbar */}
                    <div className="h-[3.6cqw] shrink-0 flex items-center gap-[1.4cqw] px-[1.4cqw] border-b-[0.08cqw] border-[#DADCE0] text-[#5F6368]">
                        {TOOLBAR_BUTTONS}
                        <span className="flex-1 min-w-0 h-[2.4cqw] flex items-center gap-[0.8cqw] px-[1.2cqw] rounded-full bg-[#F1F3F4] text-[1.1cqw] leading-none">
                            <svg viewBox="0 0 10 12" className="w-[0.8cqw] h-auto shrink-0" aria-hidden="true">
                                <rect x="1" y="5" width="8" height="6.5" rx="1.2" fill="#5F6368" />
                                <path d="M3 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="#5F6368" strokeWidth="1.2" />
                            </svg>
                            <span className="truncate">
                                <span className="text-[#202124]">{tab.url.split("/")[0]}</span>/{tab.url.split("/").slice(1).join("/")}
                            </span>
                        </span>
                        {AVATAR}
                    </div>
                    {/* The page */}
                    <div className="relative flex-1 min-h-0 overflow-hidden">{content}</div>
                </div>

                {/* Notes */}
                <div className="absolute left-[61cqw] top-[8.5cqw] z-[1] w-[36cqw] rounded-[1.1cqw] overflow-hidden bg-[#FFFDF5] shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12)]">
                    <div className="relative h-[3cqw] flex items-center px-[1.3cqw] bg-[#F4F0E4] border-b-[0.08cqw] border-[#E2DCCB]">
                        <Lights size={0.95} />
                        <span className="absolute inset-x-0 text-center text-[1.1cqw] font-semibold text-[#4A4740]">Notes</span>
                    </div>
                    <div className="px-[2.2cqw] pt-[1.4cqw] pb-[1.8cqw] text-[1.2cqw] leading-[1.7]">
                        <p className="text-[0.95cqw] text-[#9A958A]">Today at 7:30 PM</p>
                        <p className="text-[1.7cqw] font-bold leading-tight">Bio Unit 3: to review</p>
                        {CHECKLIST.map(({ item, at: t }) => {
                            const done = ticked(t);
                            return (
                                <p key={item} className="flex items-center gap-[0.8cqw] mt-[0.35cqw]">
                                    <span className={`w-[1.25cqw] h-[1.25cqw] shrink-0 rounded-full border-[0.15cqw] flex items-center justify-center transition-colors duration-200 ${done ? "bg-[#F5B300] border-[#F5B300]" : "border-[#BDB6A6]"} ${done && t >= 0 && !settled ? "lp-tick" : ""}`}>
                                        {done && <span className="w-[0.6cqw] h-[0.35cqw] -mt-[0.15cqw] border-l-[0.17cqw] border-b-[0.17cqw] border-white -rotate-45" />}
                                    </span>
                                    <span className={`transition-colors duration-300 ${done ? "text-[#9A958A] line-through" : ""}`}>{item}</span>
                                </p>
                            );
                        })}
                        <p className="mt-[0.7cqw] text-[#C0392B] font-medium">Quiz on Thursday, 9 AM</p>
                    </div>
                </div>

                {/* Pawse's small timer (Timer Only) takes the plain timer's place once it opens */}
                <ScaledTimer
                    mode="timer"
                    seconds={Math.ceil(pawseLeft(e))}
                    fish={at("done") ? 1 : 0}
                    animate={!settled}
                    className={`absolute left-[71cqw] top-[43cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45)] transition-[opacity,transform] duration-500 ${at("leap") ? "" : "opacity-0 scale-90"}`}
                />

                {/* The plain system timer, until Pawse takes over */}
                <div className={`absolute left-[71cqw] top-[42cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden bg-[#1C1C1E]/95 text-white shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.5),0_0_0_0.08cqw_rgb(255_255_255/0.1)] transition-[opacity,transform] duration-500 ${at("leap") ? "opacity-0 scale-90" : ""}`}>
                    <div className="relative h-[2.4cqw] flex items-center px-[1cqw]">
                        <Lights size={0.85} />
                        <span className="absolute inset-x-0 text-center text-[1cqw] font-semibold text-[#AEAEB2]">Timer</span>
                    </div>
                    <div className="flex items-center justify-between px-[1.4cqw] pb-[1.2cqw]">
                        <span className="text-[3.6cqw] font-extralight tabular-nums leading-none">{clock(24 * 60 + 38 - elapsed)}</span>
                        <span className="flex gap-[0.6cqw]">
                            <span className="w-[2.6cqw] h-[2.6cqw] rounded-full bg-[#3A3A3C] flex items-center justify-center text-[0.75cqw]">Cancel</span>
                            <span className="w-[2.6cqw] h-[2.6cqw] rounded-full bg-[#4A3712] text-[#FF9F0A] flex items-center justify-center text-[0.75cqw]">Pause</span>
                        </span>
                    </div>
                </div>

                {/* Dock: 7 apps, a divider, Pawse (AT_PAWSE is measured from these sizes) */}
                <div className="absolute left-[27.5cqw] bottom-[1cqw] z-[4] h-[6cqw] flex items-center gap-[1cqw] px-[0.8cqw] rounded-[1.6cqw] bg-white/60 shadow-[0_0.5cqw_2cqw_rgb(15_30_60/0.25),inset_0_0_0_0.08cqw_rgb(255_255_255/0.5)]">
                    {DOCK_APPS}
                    <span className="w-[0.15cqw] h-[4cqw] shrink-0 bg-white/60" />
                    {/* Pawse: grows under the cursor (like a dock magnifying) with its name above,
                        presses on the click, pulses a ring and bounces as it launches */}
                    <span className="relative">
                        <span
                            className={`absolute left-1/2 bottom-[calc(100%+2cqw)] -translate-x-1/2 whitespace-nowrap rounded-[0.6cqw] bg-[#2C2C2E]/90 px-[0.9cqw] py-[0.45cqw] text-[1.15cqw] font-medium leading-none text-white transition-opacity duration-200 ${hovering && !at("open") ? "" : "opacity-0"}`}
                        >
                            Pawse
                        </span>
                        <span className={`block origin-bottom transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.6,1)] ${hovering ? "-translate-y-[0.8cqw] scale-[1.35]" : ""}`}>
                            <span
                                className={`relative block w-[4.4cqw] h-[4.4cqw] rounded-[1.05cqw] bg-[url(/app/app-icon.png)] bg-cover [image-rendering:pixelated] shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.18)] ${at("open") && !settled ? "lp-launch" : ""}`}
                            >
                                {at("open") && !settled && <span className="lp-ring absolute -inset-[0.6cqw] rounded-[1.5cqw] border-[0.35cqw] border-accent" />}
                            </span>
                        </span>
                        <RunningDot on={at("open")} />
                    </span>
                </div>

                {/* The cursor: wanders while studying slowly, opens Pawse, then races through the tasks */}
                <div
                    aria-hidden="true"
                    className={`absolute left-0 top-0 z-[5] transition-[transform,opacity] ease-[cubic-bezier(.45,0,.25,1)] ${lapsing ? "duration-200" : "duration-[800ms]"} ${at("done") || settled ? "opacity-0" : ""}`}
                    style={{ transform: `translate(${cursor.x}cqw, ${cursor.y}cqw)` }}
                >
                    <svg key={clickKey} viewBox="0 0 12 17" className={`block w-[3.2cqw] h-auto origin-top-left drop-shadow-[0_0.15cqw_0.2cqw_rgb(0_0_0/0.3)] ${clickKey === "move" ? "" : "lp-click"}`}>
                        <path d="M1 1v13.2l3.3-3.2 2.3 5.1 2.3-1-2.3-5H11z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
                    </svg>
                </div>
            </div>
        </div>
    );
}

/* The parts that never change, made once (the screen re-renders often during the time-lapse). */
const MENU_LEFT = (
    <span className="flex items-center gap-[1.7cqw]">
        <span className="w-[1.2cqw] h-[1.2cqw] rounded-full bg-[#1D1D1F]" />
        <span className="font-bold">Browser</span>
        {["File", "Edit", "View", "History", "Bookmarks", "Window", "Help"].map((m) => (
            <span key={m}>{m}</span>
        ))}
    </span>
);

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
    </>
);

const TOOLBAR_BUTTONS = (
    <>
        <svg viewBox="0 0 24 10" className="w-[3.4cqw] h-auto shrink-0" aria-hidden="true">
            <path d="M5 1 1 5l4 4M1 5h8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="m19 1 4 4-4 4M23 5h-8" fill="none" stroke="#BDC1C6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg viewBox="0 0 12 12" className="w-[1.25cqw] h-auto shrink-0" aria-hidden="true">
            <path d="M10 6a4 4 0 1 1-1.2-2.85M10 1.5V4H7.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    </>
);

/* Profile: a generic avatar */
const AVATAR = (
    <span className="relative w-[2cqw] h-[2cqw] shrink-0 rounded-full overflow-hidden bg-[#C9D6E3]">
        <span className="absolute left-1/2 top-[22%] w-[38%] h-[38%] -translate-x-1/2 rounded-full bg-white" />
        <span className="absolute left-1/2 top-[66%] w-[70%] h-[60%] -translate-x-1/2 rounded-full bg-white" />
    </span>
);

const DOCK_APPS = (["files", "browser", "notes", "calendar", "music", "clock", "settings"] as const).map((app) => (
    <span key={app} className="relative">
        <DockIcon app={app} />
        {(app === "browser" || app === "notes" || app === "clock") && <RunningDot />}
    </span>
));
