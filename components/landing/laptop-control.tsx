"use client";

import { laptopShow, reached, useShowTime } from "./laptop-show";

/**
 * The laptop demo's one control, on the mat centred under the laptop (where a video's controls sit):
 * Pause / Play while it runs (the slow-study loop never ends on its own, so motion
 * that starts by itself can be stopped: WCAG 2.2.2), Replay once it has finished
 * (watching it again is the visitor's choice, never forced on a scroll back).
 * Hidden with reduced motion, where nothing moves.
 */
export default function LaptopControl() {
    const { beat, show } = useShowTime();
    if (show.settled) return null;

    const finished = show.mode === "play" && reached(beat, "done");
    const action = finished ? "replay" : show.userPaused ? "play" : "pause";
    const label = { replay: "Replay", play: "Play", pause: "Pause" }[action];

    return (
        <button
            type="button"
            onClick={() => (finished ? laptopShow.replay() : laptopShow.togglePause())}
            aria-label={`${label} the laptop demo`}
            className="absolute left-1/2 -translate-x-1/2 top-full mt-[calc(var(--lw)*0.1)] z-30 inline-flex items-center gap-1.5 h-8 pl-2.5 pr-3 rounded-pill bg-white/90 text-ink text-xs font-semibold shadow-[0_2px_8px_rgb(20_14_10/0.18)] ring-1 ring-black/10 cursor-pointer select-none transition-colors duration-(--duration-micro) hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="w-3.5 h-3.5">
                {action === "pause" && (
                    <>
                        <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                        <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
                    </>
                )}
                {action === "play" && <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" fill="currentColor" />}
                {action === "replay" && <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2v3.5h3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
            </svg>
            {label}
        </button>
    );
}
