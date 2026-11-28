"use client";

import { useState } from "react";
import { BEATS, between, clock, reached, useSeconds, useShowTime, type Beat } from "./laptop-show";
import ScaledTimer from "./scaled-timer";

/**
 * What's on the visitor's laptop in the hero: a real-looking desktop mid-study.
 * A browser full of tabs showing a reviewer PDF, a Notes checklist, the system's
 * plain Timer counting down, and a dock with Pawse at the end. When the laptop
 * lands (laptop-show) the screen pushes in on the dock while the cursor goes for
 * Pawse: the icon grows under it with its name above, presses, pulses a ring and
 * bounces. The view eases back out as Void leaps out of the icon (laptop-popouts)
 * and Pawse's small timer takes the plain timer's place, then the session plays
 * as a time-lapse: the clock and the reviewer's pages race and the checklist ticks
 * off, ending on the break.
 *
 * Generic on purpose (no real OS or brand marks). Sized in container-query units
 * (cqw) of the screen (100 × 62.5), so it scales like a screenshot. Exposed to
 * assistive tech as one labelled image.
 */

const TABS: { title: string; icon: "pdf" | "slides" | "cards" | "video" }[] = [
    { title: "Bio Reviewer – Unit 3.pdf", icon: "pdf" },
    { title: "Lecture 7: Cellular Respiration", icon: "slides" },
    { title: "Flashcards · Bio 101", icon: "cards" },
    { title: "Krebs Cycle, Explained", icon: "video" },
    { title: "Past Exam 2023.pdf", icon: "pdf" },
];

// Pawse's dock icon, where the cursor clicks (its centre in the screen's cqw; see the dock below).
const AT_PAWSE = { x: 69.4, y: 58.3 };
const RESTING = { x: 40, y: 31 };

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

function Favicon({ kind }: { kind: (typeof TABS)[number]["icon"] }) {
    const base = "w-[1.35cqw] h-[1.35cqw] shrink-0 rounded-[0.25cqw] flex items-center justify-center text-white font-bold text-[0.62cqw] leading-none";
    if (kind === "pdf") return <span className={`${base} bg-[#E5483B]`}>PDF</span>;
    if (kind === "slides") return <span className={`${base} bg-[#F4B400]`}><span className="w-[0.75cqw] h-[0.5cqw] rounded-[0.08cqw] bg-white" /></span>;
    if (kind === "cards") return <span className={`${base} bg-[#7B61FF]`}><span className="w-[0.55cqw] h-[0.75cqw] rounded-[0.1cqw] bg-white" /></span>;
    return (
        <span className={`${base} bg-[#E62117]`}>
            <span className="w-0 h-0 border-y-[0.3cqw] border-y-transparent border-l-[0.5cqw] border-l-white ml-[0.1cqw]" />
        </span>
    );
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

// The checklist: the first two are done already; the rest tick off through the time-lapse (ms into it).
const CHECKLIST: { item: string; at: number }[] = [
    { item: "Glycolysis (cytoplasm)", at: -1 },
    { item: "ATP totals for each stage", at: -1 },
    { item: "Krebs cycle products", at: 1200 },
    { item: "Draw the ETC diagram", at: 2700 },
    { item: "Flashcards, round 2", at: 4200 },
];

const SESSION = 50 * 60;
const BREAK = 10 * 60;

/** Seconds left on Pawse's clock, `e` ms into the show: a session that races to 0, then the break. */
function pawseLeft(e: number) {
    const raced = SESSION - (BEATS.lapse - BEATS.leap) / 1000;
    if (e < BEATS.lapse) return SESSION - Math.max(0, e - BEATS.leap) / 1000;
    if (e < BEATS.done) return raced * (1 - between(e, "lapse", "done"));
    return BREAK - (e - BEATS.done) / 1000;
}

export default function LaptopDesktop() {
    const { beat, e, settled } = useShowTime();
    const [loaded] = useState(() => (typeof performance === "undefined" ? 0 : performance.now()));
    const elapsed = useSeconds(loaded);

    const at = (b: Beat) => reached(beat, b);
    const cursor = at("toDock") ? AT_PAWSE : RESTING;
    // The screen pushes in on the dock while the cursor goes for Pawse, and eases back out as it opens.
    const pushed = at("toDock") && !at("leap") && !settled;
    const hovering = at("hover") && !at("leap");
    const lapse = between(e, "lapse", "done");
    const minutes = 42 + Math.round(50 * lapse);
    const time = `${7 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")} PM`;
    const page = 3 + Math.round(9 * lapse);
    const ticked = (t: number) => t < 0 || e >= BEATS.lapse + t;

    return (
        <div
            role="img"
            aria-label="A laptop desktop mid-study: a browser full of tabs showing a biology reviewer, a notes checklist and a plain timer. The cursor opens PAWSE from the dock."
            className="@container absolute inset-0 overflow-hidden select-none font-sans text-[#1D1D1F]"
        >
            {/* Everything on screen, so it can push in on the dock (origin: Pawse's icon) */}
            <div
                className="absolute inset-0 origin-[69.4%_93.3%] transition-transform duration-[900ms] ease-[cubic-bezier(.45,0,.25,1)] bg-[radial-gradient(120%_60%_at_15%_105%,#5E8FB8_0%,#5E8FB8_38%,transparent_39%),radial-gradient(110%_55%_at_85%_110%,#7FA9CB_0%,#7FA9CB_42%,transparent_43%),radial-gradient(140%_70%_at_50%_120%,#A9C7E0_0%,#A9C7E0_50%,transparent_51%),linear-gradient(180deg,#9CC8EE_0%,#CFE3F4_45%,#F7DCC8_100%)]"
                style={{ transform: pushed ? "scale(1.45)" : "none" }}
            >
            {/* Menu bar */}
            <div className="absolute inset-x-0 top-0 z-[3] h-[2.8cqw] flex items-center justify-between px-[1.6cqw] bg-white/55 backdrop-blur-sm text-[1.2cqw] leading-none">
                <span className="flex items-center gap-[1.7cqw]">
                    <span className="w-[1.2cqw] h-[1.2cqw] rounded-full bg-[#1D1D1F]" />
                    <span className="font-bold">Browser</span>
                    {["File", "Edit", "View", "History", "Bookmarks", "Window", "Help"].map((m) => (
                        <span key={m}>{m}</span>
                    ))}
                </span>
                <span className="flex items-center gap-[1.5cqw]">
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
                    <span className="font-medium tabular-nums">Fri Nov 29&nbsp;&nbsp;{time}</span>
                </span>
            </div>

            {/* Browser */}
            <div className="absolute left-[2.2cqw] top-[4.4cqw] z-[1] w-[63cqw] h-[47.5cqw] rounded-[1.1cqw] overflow-hidden bg-white shadow-[0_1.6cqw_4cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12)] flex flex-col">
                {/* Tab strip */}
                <div className="h-[4.2cqw] shrink-0 flex items-end gap-[0.3cqw] pl-[1.4cqw] pr-[1cqw] bg-[#DEE1E6]">
                    <span className="self-center mr-[1.2cqw]">
                        <Lights />
                    </span>
                    {TABS.map((tab, i) => (
                        <span
                            key={tab.title}
                            className={`relative flex items-center gap-[0.6cqw] min-w-0 h-[3.2cqw] px-[1cqw] text-[1.05cqw] leading-none ${i === 0 ? "flex-[1.3_1_0] bg-white rounded-t-[0.8cqw] text-[#1D1D1F]" : "flex-[1_1_0] text-[#4A4D52]"}`}
                        >
                            <Favicon kind={tab.icon} />
                            <span className="truncate">{tab.title}</span>
                            {i > 0 && i < TABS.length && <span className="absolute left-0 top-[25%] h-[50%] w-[0.08cqw] bg-[#A9ADB3]" />}
                        </span>
                    ))}
                    <span className="self-center ml-[0.6cqw] text-[1.6cqw] leading-none text-[#4A4D52]">+</span>
                </div>
                {/* Toolbar */}
                <div className="h-[3.6cqw] shrink-0 flex items-center gap-[1.4cqw] px-[1.4cqw] border-b-[0.08cqw] border-[#DADCE0] text-[#5F6368]">
                    <svg viewBox="0 0 24 10" className="w-[3.4cqw] h-auto shrink-0" aria-hidden="true">
                        <path d="M5 1 1 5l4 4M1 5h8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="m19 1 4 4-4 4M23 5h-8" fill="none" stroke="#BDC1C6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <svg viewBox="0 0 12 12" className="w-[1.25cqw] h-auto shrink-0" aria-hidden="true">
                        <path d="M10 6a4 4 0 1 1-1.2-2.85M10 1.5V4H7.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="flex-1 min-w-0 h-[2.4cqw] flex items-center gap-[0.8cqw] px-[1.2cqw] rounded-full bg-[#F1F3F4] text-[1.1cqw] leading-none">
                        <svg viewBox="0 0 10 12" className="w-[0.8cqw] h-auto shrink-0" aria-hidden="true">
                            <rect x="1" y="5" width="8" height="6.5" rx="1.2" fill="#5F6368" />
                            <path d="M3 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="#5F6368" strokeWidth="1.2" />
                        </svg>
                        <span className="truncate">
                            <span className="text-[#202124]">lms.university.edu</span>/bio101/unit-3/reviewer.pdf
                        </span>
                    </span>
                    {/* Profile: a generic avatar */}
                    <span className="relative w-[2cqw] h-[2cqw] shrink-0 rounded-full overflow-hidden bg-[#C9D6E3]">
                        <span className="absolute left-1/2 top-[22%] w-[38%] h-[38%] -translate-x-1/2 rounded-full bg-white" />
                        <span className="absolute left-1/2 top-[66%] w-[70%] h-[60%] -translate-x-1/2 rounded-full bg-white" />
                    </span>
                </div>
                {/* PDF viewer */}
                <div className="relative flex-1 min-h-0 bg-[#525659] overflow-hidden">
                    <div className="h-[3cqw] flex items-center justify-between px-[1.6cqw] bg-[#323639] text-[1cqw] text-[#E8EAED]">
                        <span className="truncate">Bio Reviewer – Unit 3.pdf</span>
                        <span className="flex items-center gap-[1.4cqw]">
                            <span>
                                <span className="px-[0.5cqw] py-[0.2cqw] bg-[#191B1C] rounded-[0.2cqw] tabular-nums">{page}</span> / 12
                            </span>
                            <span>–&nbsp;&nbsp;100%&nbsp;&nbsp;+</span>
                        </span>
                    </div>
                    <div className="absolute left-1/2 -translate-x-1/2 top-[4.4cqw] w-[40cqw] bg-white px-[3.4cqw] pt-[2.8cqw] pb-[6cqw] shadow-[0_0.3cqw_1cqw_rgb(0_0_0/0.4)] text-[1.18cqw] leading-[1.55] text-[#2A2A2A]">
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
                </div>
            </div>

            {/* Notes */}
            <div className="absolute left-[61cqw] top-[8.5cqw] z-[1] w-[36cqw] rounded-[1.1cqw] overflow-hidden bg-[#FFFDF5] shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45),0_0_0_0.08cqw_rgb(0_0_0/0.12)]">
                <div className="relative h-[3cqw] flex items-center px-[1.3cqw] bg-[#F4F0E4] border-b-[0.08cqw] border-[#E2DCCB]">
                    <Lights size={0.95} />
                    <span className="absolute inset-x-0 text-center text-[1.1cqw] font-semibold text-[#4A4740]">Notes</span>
                </div>
                <div className="px-[2.2cqw] pt-[1.6cqw] pb-[2.2cqw] text-[1.2cqw] leading-[1.75]">
                    <p className="text-[0.95cqw] text-[#9A958A]">Today at 7:30 PM</p>
                    <p className="text-[1.7cqw] font-bold leading-tight">Bio Unit 3: to review</p>
                    {CHECKLIST.map(({ item, at: t }) => {
                        const done = ticked(t);
                        return (
                            <p key={item} className="flex items-center gap-[0.8cqw] mt-[0.4cqw]">
                                <span className={`w-[1.25cqw] h-[1.25cqw] shrink-0 rounded-full border-[0.15cqw] flex items-center justify-center transition-colors duration-200 ${done ? "bg-[#F5B300] border-[#F5B300]" : "border-[#BDB6A6]"} ${done && t >= 0 && !settled ? "lp-tick" : ""}`}>
                                    {done && <span className="w-[0.6cqw] h-[0.35cqw] -mt-[0.15cqw] border-l-[0.17cqw] border-b-[0.17cqw] border-white -rotate-45" />}
                                </span>
                                <span className={`transition-colors duration-300 ${done ? "text-[#9A958A] line-through" : ""}`}>{item}</span>
                            </p>
                        );
                    })}
                    <p className="mt-[0.9cqw] text-[#C0392B] font-medium">Quiz on Thursday, 9 AM</p>
                </div>
            </div>

            {/* Pawse's small timer (Timer Only) takes the plain timer's place once it opens */}
            <ScaledTimer
                mode="timer"
                seconds={Math.ceil(pawseLeft(e))}
                fish={at("done") ? 1 : 0}
                animate={!settled}
                className={`absolute left-[71cqw] top-[42cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.45)] transition-[opacity,transform] duration-500 ${at("leap") ? "" : "opacity-0 scale-90"}`}
            />

            {/* The plain system timer, until Pawse takes over */}
            <div className={`absolute left-[71cqw] top-[41cqw] z-[1] w-[21cqw] rounded-[1.1cqw] overflow-hidden bg-[#1C1C1E]/95 text-white shadow-[0_1.4cqw_3.6cqw_-0.6cqw_rgb(15_30_60/0.5),0_0_0_0.08cqw_rgb(255_255_255/0.1)] transition-[opacity,transform] duration-500 ${at("leap") ? "opacity-0 scale-90" : ""}`}>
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
            <div className="absolute left-[27.5cqw] bottom-[1cqw] z-[4] h-[6cqw] flex items-center gap-[1cqw] px-[0.8cqw] rounded-[1.6cqw] bg-white/40 backdrop-blur-md shadow-[0_0.5cqw_2cqw_rgb(15_30_60/0.25),inset_0_0_0_0.08cqw_rgb(255_255_255/0.5)]">
                {(["files", "browser", "notes", "calendar", "music", "clock", "settings"] as const).map((app) => (
                    <span key={app} className="relative">
                        <DockIcon app={app} />
                        {(app === "browser" || app === "notes" || app === "clock") && <RunningDot />}
                    </span>
                ))}
                <span className="w-[0.15cqw] h-[4cqw] shrink-0 bg-white/60" />
                {/* Pawse: grows under the cursor (like a dock magnifying) with its name above,
                    presses on the click, pulses a ring and bounces as it launches */}
                <span className="relative">
                    <span
                        className={`absolute left-1/2 bottom-[calc(100%+2cqw)] -translate-x-1/2 whitespace-nowrap rounded-[0.6cqw] bg-[#2C2C2E]/90 px-[0.9cqw] py-[0.45cqw] text-[1.15cqw] font-medium leading-none text-white transition-opacity duration-200 ${hovering && !at("open") ? "" : "opacity-0"}`}
                    >
                        Pawse
                    </span>
                    <span
                        className={`block origin-bottom transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.6,1)] ${hovering ? "-translate-y-[0.8cqw] scale-[1.35]" : ""}`}
                    >
                        <span
                            className={`relative block w-[4.4cqw] h-[4.4cqw] rounded-[1.05cqw] bg-[url(/app/app-icon.png)] bg-cover [image-rendering:pixelated] shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.18)] ${at("open") && !settled ? "lp-launch" : ""}`}
                        >
                            {at("open") && !settled && <span className="lp-ring absolute -inset-[0.6cqw] rounded-[1.5cqw] border-[0.35cqw] border-accent" />}
                        </span>
                    </span>
                    <RunningDot on={at("open")} />
                </span>
            </div>

            {/* The cursor: drifts while reading, goes for Pawse and rests on it, clicks, then gets out of the way */}
            <div
                aria-hidden="true"
                className={`absolute left-0 top-0 z-[5] transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(.45,0,.25,1)] ${at("leap") ? "opacity-0" : ""}`}
                style={{ transform: `translate(${cursor.x}cqw, ${cursor.y}cqw)` }}
            >
                <svg key={at("open") ? "click" : "move"} viewBox="0 0 12 17" className={`block w-[3.2cqw] h-auto origin-top-left drop-shadow-[0_0.15cqw_0.2cqw_rgb(0_0_0/0.3)] ${at("open") ? "lp-click" : beat === "study" ? "lp-cursor-idle" : ""}`}>
                    <path d="M1 1v13.2l3.3-3.2 2.3 5.1 2.3-1-2.3-5H11z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
                </svg>
            </div>
            </div>
        </div>
    );
}
