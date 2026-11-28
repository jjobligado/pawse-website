"use client";

import { useState } from "react";
import { clock, reached, useLaptopShow, useSeconds } from "./laptop-show";

/**
 * What's on the visitor's laptop in the hero: someone studying. A browser full of
 * tabs (a reviewer, lecture slides, flashcards), notes beside it, and a plain timer
 * in the corner. When the laptop lands (laptop-show), the plain timer rings and gets
 * snoozed, the cursor opens Pawse from the dock and the desktop dims a little while
 * Pawse's pieces pop out around the laptop (laptop-popouts).
 *
 * Sized in container-query units (cqw) of the laptop screen, so it scales with the
 * laptop like a screenshot. Exposed to assistive tech as one labelled image.
 */

const TABS = ["Bio Reviewer.pdf", "Lecture 7 slides", "Flashcards", "Past exam.pdf", "Video: Krebs cycle"];
const NOTES = [92, 80, 88, 60, 84, 72, 90, 66, 78];
const DOCK = ["#5AA9E6", "#F2B84B", "#7BC47F", "#E27D7D"];

// Where the cursor's tip goes (cqw of the screen): the plain timer, then Pawse in the dock.
const AT_TIMER = { x: 87, y: 44 };
const AT_DOCK = { x: 64.4, y: 57 };
const RESTING = { x: 44, y: 33 };

export default function LaptopDesktop() {
    const { beat } = useLaptopShow();
    const [loaded] = useState(() => (typeof performance === "undefined" ? 0 : performance.now()));
    const elapsed = useSeconds(loaded, !reached(beat, "ring"));

    const ringing = beat === "ring";
    const snoozed = reached(beat, "snoozed");
    const open = reached(beat, "open");
    const cursor = reached(beat, "toDock") ? AT_DOCK : reached(beat, "ring") ? AT_TIMER : RESTING;
    const clicking = beat === "snoozed" || beat === "open";

    return (
        <div
            role="img"
            aria-label="A laptop desktop mid-study: a browser full of tabs, notes and a plain timer. The timer rings and gets snoozed, then PAWSE opens from the dock."
            className="@container absolute inset-0 overflow-hidden bg-[linear-gradient(160deg,#DCEEFF_0%,#EAF4FF_45%,#FCEFE2_100%)] select-none"
        >
            {/* Menu bar */}
            <div className="absolute inset-x-0 top-0 h-[3.4cqw] flex items-center justify-between px-[2cqw] bg-white/60 text-[1.6cqw] text-ink-soft">
                <span className="flex gap-[1.8cqw]">
                    <span className="font-semibold text-ink">Browser</span>
                    <span>File</span>
                    <span>Edit</span>
                    <span>View</span>
                </span>
                <span>7:42 PM</span>
            </div>

            {/* Browser: lots of tabs open, a lecture slide showing */}
            <div className="absolute left-[3cqw] top-[6.5cqw] w-[62cqw] h-[44cqw] rounded-[1.2cqw] bg-white overflow-hidden shadow-[0_1cqw_3cqw_rgb(20_40_70/0.22)]">
                <div className="flex gap-[0.6cqw] h-[5cqw] px-[1.2cqw] pt-[1cqw] bg-[#E9EDF2] overflow-hidden">
                    {TABS.map((tab, i) => (
                        <span
                            key={tab}
                            className={`flex-[0_1_14cqw] min-w-0 truncate rounded-t-[0.8cqw] px-[1.4cqw] py-[1.1cqw] text-[1.45cqw] leading-none font-medium text-ink-soft ${i === 1 ? "bg-white" : "bg-[#DCE2E9]"}`}
                        >
                            {tab}
                        </span>
                    ))}
                </div>
                <div className="px-[4cqw] py-[3cqw]">
                    <p className="text-[3.3cqw] font-bold leading-tight text-[#1D2433]">Cellular Respiration</p>
                    <div className="mt-[3.5cqw] flex items-center gap-[1cqw]">
                        {["Glycolysis", "Krebs cycle", "ETC"].map((step, i) => (
                            <span key={step} className="contents">
                                {i > 0 && <span className="w-[2.4cqw] h-[0.3cqw] shrink-0 bg-[#9FD2F7]" />}
                                <span className="flex-1 rounded-[1cqw] border-[0.25cqw] border-[#9FD2F7] bg-sky-100 py-[3cqw] text-center text-[1.55cqw] font-semibold text-[#1B5F8F]">
                                    {step}
                                </span>
                            </span>
                        ))}
                    </div>
                    <p className="mt-[4cqw] text-[1.4cqw] font-medium text-[#8A8F98]">Slide 12 / 40</p>
                </div>
            </div>

            {/* Notes */}
            <div className="absolute left-[60cqw] top-[12cqw] w-[36cqw] h-[38cqw] rounded-[1.2cqw] bg-[#FFFDF6] p-[2.4cqw] shadow-[0_1cqw_3cqw_rgb(20_40_70/0.22)]">
                <p className="text-[2.1cqw] font-bold text-ink">Notes</p>
                {NOTES.map((w, i) => (
                    <span key={i} className="block h-[0.9cqw] mt-[2cqw] rounded-full bg-[#C7CED8]" style={{ width: `${w}%` }} />
                ))}
            </div>

            {/* The plain timer: counts down, rings, gets snoozed, and goes once Pawse opens */}
            <div
                className={`absolute right-[3cqw] top-[39cqw] z-[3] w-[19cqw] rounded-[1.4cqw] px-[1.8cqw] py-[1.3cqw] text-white shadow-[0_1cqw_3cqw_rgb(0_0_0/0.3)] transition-[opacity,transform,background-color] duration-300 ${ringing ? "bg-[#D64545] lp-shake" : "bg-[#2C2C2E]"} ${open ? "opacity-0 scale-75" : ""}`}
            >
                <span className={`block text-[1.3cqw] font-medium ${ringing ? "text-[#FFE0E0]" : "text-[#AAA]"}`}>{ringing ? "Time's up" : "Timer"}</span>
                <span className={`block whitespace-nowrap tabular-nums font-light ${snoozed ? "text-[2.6cqw] leading-[1.75] text-[#BBB]" : "text-[4cqw] leading-[1.15]"}`}>
                    {snoozed ? "Snoozed" : ringing ? "00:00" : clock(24 * 60 + 38 - elapsed)}
                </span>
            </div>

            {/* Focus: the study tabs dim a little once Pawse is open */}
            <div className={`absolute inset-0 z-[2] bg-[#0C1A2B] transition-opacity duration-700 ${open ? "opacity-[0.22]" : "opacity-0"}`} />

            {/* Dock, with Pawse last */}
            <div className="absolute left-[31cqw] top-[53.6cqw] z-[4] w-[38cqw] h-[7cqw] flex items-center gap-[2cqw] px-[2cqw] rounded-[2cqw] bg-white/55 shadow-[0_0.6cqw_2cqw_rgb(20_40_70/0.15)]">
                {DOCK.map((c) => (
                    <span key={c} className="w-[5.2cqw] h-[5.2cqw] shrink-0 rounded-[1.3cqw]" style={{ background: c }} />
                ))}
                <span className={`relative w-[5.2cqw] h-[5.2cqw] shrink-0 rounded-[1.3cqw] bg-white bg-[url(/images/logo.png)] bg-center bg-[length:72%] bg-no-repeat ${open ? "lp-dock-bounce" : ""}`}>
                    {open && <span className="absolute -bottom-[1.3cqw] left-1/2 -ml-[0.35cqw] w-[0.7cqw] h-[0.7cqw] rounded-full bg-ink-soft" />}
                </span>
            </div>

            {/* The cursor: drifts while reading, snoozes the timer, opens Pawse, then gets out of the way */}
            <div
                aria-hidden="true"
                className={`absolute left-0 top-0 z-[5] transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(.45,0,.25,1)] ${reached(beat, "timer") ? "opacity-0" : ""}`}
                style={{ transform: `translate(${cursor.x}cqw, ${cursor.y}cqw)` }}
            >
                <svg key={clicking ? beat : "move"} viewBox="0 0 12 17" className={`block w-[2.6cqw] h-auto origin-top-left ${clicking ? "lp-click" : beat === "study" ? "lp-cursor-idle" : ""}`}>
                    <path d="M1 1v13.2l3.3-3.2 2.3 5.1 2.3-1-2.3-5H11z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
                </svg>
            </div>
        </div>
    );
}
