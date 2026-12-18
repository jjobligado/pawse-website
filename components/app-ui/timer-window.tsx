/* eslint-disable @next/next/no-img-element -- app icons at their native pixel sizes, inside a scaled replica */

import { BREAK_FRAME_MS, appLoop, sequenceKeyframes } from "@/components/landing/cat-loops";

/**
 * The PAWSE timer window, rebuilt from the desktop app as a display (nothing
 * here is a control). Source of truth: the app's src/renderer/timer/timer.html
 * and timer.css, plus index.css for the title bar and dialog (educ-jkescritor/
 * Pawse, test-branch). Same markup order, sizes, colours and icons (public/app/
 * icons, the app's own files); styles are the .at-* rules in globals.css.
 *
 * Laid out at the app's real size (294x422 window, 224x232 Cat Only, 224x92
 * Timer Only); the parent scales it. Every interactive state the demo needs is
 * a prop: which mode, whether the pointer is over it (the app's :hover look),
 * which control is highlighted or pressed, and whether Select Mode is open.
 */

export type TimerCat = "tux" | "ginger" | "void";
export type TimerMode = "default" | "cat" | "timer";
/** Named parts the demo can point at (data-part) and highlight. */
export type TimerPart = "resize" | "cat-only" | "timer-only" | "restore";

// The idle strips (64px frames), 5 frames each. Break time in the app (timer.js startBreakIdleLoop): the cat rests on
// its still for 2.5s, then the strip runs three times through (Tux 0.6s a loop, Ginger and Void 0.75s), and repeats.
const IDLE_FRAMES = 5;

// The break strips (64px frames), played once when the cat is clicked: Tux grooms,
// Ginger does zoomies, Void gets petted (docs/design/SPRITES.md)
const BREAK: Record<TimerCat, 7 | 9 | 10> = { tux: 10, ginger: 9, void: 7 };
/** How long one break animation lasts. */
export { BREAK_FRAME_MS };
export const breakMs = (cat: TimerCat) => BREAK[cat] * BREAK_FRAME_MS;

const FISH: Record<TimerCat, string> = {
    tux: "/images/completed-tuxedo-fish.png",
    ginger: "/images/completed-orange-fish.png",
    void: "/images/completed-black-fish.png",
};

const ICONS = "/app/icons";

function format(seconds: number) {
    const s = Math.max(0, seconds);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function TimerWindow({
    cat,
    seconds,
    fish,
    mode = "default",
    hover = false,
    modalOpen = false,
    hot = null,
    down = null,
    animate = true,
    playing = false,
}: {
    cat: TimerCat;
    /** Time left, in seconds. */
    seconds: number;
    /** Completed cycles, out of 4. */
    fish: number;
    mode?: TimerMode;
    /** The app's :hover look (mini modes show their controls). */
    hover?: boolean;
    /** Select Mode dialog (opened by the title bar's Resize button). */
    modalOpen?: boolean;
    /** Control under the pointer. */
    hot?: TimerPart | null;
    /** Control being pressed. */
    down?: TimerPart | null;
    /** Play the idle loop (off for reduced motion). */
    animate?: boolean;
    /** Play the break animation once (the cat was clicked); keep it on for breakMs(cat). */
    playing?: boolean;
}) {
    const state = (part: TimerPart) => `${hot === part ? " is-hot" : ""}${down === part ? " is-down" : ""}`;
    const idleName = `at-idle-${cat}`;
    const idleAnim = sequenceKeyframes(idleName, appLoop(cat, "idle", IDLE_FRAMES), "background-position", (f) => `${-f * 64}px 0`);

    return (
        <div className={`at-win${mode === "cat" ? " is-cat" : mode === "timer" ? " is-timer" : ""}${hover ? " is-hover" : ""}`}>
            {/* Keyed by mode: they remount on a mode change and fade in (.at-settle) */}
            <div key={`bar-${mode}`} className="at-titlebar">
                <div className="at-title">
                    <img src="/images/logo-mark.png" alt="" className="at-logo" />
                    <span className="at-name">PAWSE</span>
                </div>
                <div className="at-ctls">
                    <span className="at-ctl"><img src={`${ICONS}/hub-btn.png`} alt="" /></span>
                    <span className="at-divider" />
                    <span className="at-ctl"><img src={`${ICONS}/minimize-btn.png`} alt="" /></span>
                    <span data-part="resize" className={`at-ctl${state("resize")}`}><img src={`${ICONS}/decrease-btn.png`} alt="" /></span>
                    <span className="at-ctl"><img src={`${ICONS}/home-btn.png`} alt="" /></span>
                </div>
            </div>

            <div key={`main-${mode}`} className="at-main">
                <div className="at-time">
                    <span className="at-digits">{format(seconds)}</span>
                </div>
                <div className="at-fish">
                    {[0, 1, 2, 3].map((i) => (
                        <span key={i} style={{ backgroundImage: `url(${i < fish ? FISH[cat] : `${ICONS}/uncompleted-fish.png`})` }} />
                    ))}
                </div>
                <div className="at-cat">
                    <style>{idleAnim.css}</style>
                    <span
                        className="at-sprite"
                        style={
                            playing && animate
                                ? {
                                      backgroundImage: `url(/sprites/${cat}-body-break-sheet.png)`,
                                      backgroundSize: `${BREAK[cat] * 64}px 64px`,
                                      animation: `at-strip-${BREAK[cat]} ${breakMs(cat)}ms steps(${BREAK[cat]}) 1`,
                                  }
                                : {
                                      backgroundImage: `url(/sprites/${cat}-body-idle-sheet.png)`,
                                      backgroundSize: `${IDLE_FRAMES * 64}px 64px`,
                                      animation: animate ? `${idleName} ${idleAnim.durationMs}ms step-end infinite` : undefined,
                                  }
                        }
                    />
                </div>
                <div className="at-controls">
                    <span data-part="restore" className={`at-btn at-restore${state("restore")}`}><img src={`${ICONS}/increase-btn.png`} alt="" /></span>
                    <span className="at-btn"><img src={`${ICONS}/soundon-btn.png`} alt="" /></span>
                    <span className="at-btn at-play"><img src={`${ICONS}/pause-btn.png`} alt="" /></span>
                    <span className="at-btn"><img src={`${ICONS}/skip-btn.png`} alt="" /></span>
                </div>
            </div>

            <div className={`at-modal${modalOpen ? " is-open" : ""}`}>
                <div className="at-dialog">
                    <p className="at-dialog-title">Select Mode</p>
                    <div className="at-options">
                        <span data-part="timer-only" className={`at-option${state("timer-only")}`}>Timer Only</span>
                        <span data-part="cat-only" className={`at-option${state("cat-only")}`}>Cat Only</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
