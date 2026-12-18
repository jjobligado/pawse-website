/**
 * How the desktop app (educ-jkescritor/Pawse, src/renderer/timer/timer.css and timer.js) plays its cats, as frame
 * sequences, so every cat on the site moves like the app's.
 *
 * Focus and break time both alternate the same two beats: the cat rests on its still for 2.5s, then its strip plays
 * three times through and it goes back to the still (the app's `steps(N, jump-none) 3`, one loop = LOOP_MS below).
 * Petting (the break strip) plays once, 0.1s a frame. The rests are frame 0 of each strip, except Ginger's focus
 * still, which is her last frame (the app's `orange_cat_work_static` is the sleeping pose).
 */

export type TimerCatId = "void" | "ginger" | "tux";
export type CatState = "focus" | "idle";

/** One step of a frame sequence: which frame, and for how long. */
export interface FrameStep {
    frame: number;
    ms: number;
}

/** The app's rest between loops (timer.js: 2500). */
export const REST_MS = 2500;
/**
 * On the site each cat rests a little differently (Void keeps the app's 2.5s), so three cats on one screen drift
 * in and out of step instead of all moving at once. START_OFFSET_MS also starts them at different points of their
 * cycle (a negative animation delay), so they don't begin in step either.
 */
export const REST_BY_CAT: Record<TimerCatId, number> = { void: 2500, ginger: 3300, tux: 1900 };
export const START_OFFSET_MS: Record<TimerCatId, number> = { void: 0, ginger: 1400, tux: 900 };
/** Loops per play (timer.css: `steps(N, jump-none) 3`). */
export const LOOPS = 3;
/** The petting strip: one frame per 100ms (timer.css: 0.9s / 9, 0.7s / 7, 1.0s / 10). */
export const BREAK_FRAME_MS = 100;

/** One loop of each strip, in ms (timer.css). */
export const LOOP_MS: Record<CatState, Record<TimerCatId, number>> = {
    focus: { ginger: 1200, void: 1000, tux: 1000 },
    idle: { ginger: 750, void: 750, tux: 600 },
};

/** The rest frame of a strip: frame 0, but Ginger's focus still is the last frame of her sleeping strip. */
const restFrame = (cat: TimerCatId, state: CatState, frames: number) => (cat === "ginger" && state === "focus" ? frames - 1 : 0);

/** Rest (2.5s in the app, a little different per cat here), then play the strip three times: the app's focus and break-idle cycle, as one sequence of one strip. */
export function appLoop(cat: TimerCatId, state: CatState, frames: number): FrameStep[] {
    const each = LOOP_MS[state][cat] / frames;
    return [
        { frame: restFrame(cat, state, frames), ms: REST_BY_CAT[cat] },
        ...Array.from({ length: LOOPS * frames }, (_, i) => ({ frame: i % frames, ms: each })),
    ];
}

/** The petting strip played once, 0.1s a frame. */
export const breakSequence = (frames: number): FrameStep[] => Array.from({ length: frames }, (_, i) => ({ frame: i, ms: BREAK_FRAME_MS }));

/**
 * Discrete keyframes for a sequence. `step-end` holds each keyframe's frame until the next, so durations can
 * differ per frame. `at` turns a frame into the property value ("translateX(...)" or a background position).
 */
export function sequenceKeyframes(name: string, steps: readonly FrameStep[], property: string, at: (frame: number) => string) {
    const total = steps.reduce((sum, s) => sum + s.ms, 0);
    let elapsed = 0;
    const rules = steps.map(({ frame, ms }) => {
        const pct = (elapsed / total) * 100;
        elapsed += ms;
        return `${pct.toFixed(3)}% { ${property}: ${at(frame)}; }`;
    });
    // End on the last frame so a one-shot animation (fill: forwards) holds it.
    rules.push(`100% { ${property}: ${at(steps[steps.length - 1].frame)}; }`);
    return { css: `@keyframes ${name} { ${rules.join(" ")} }`, durationMs: total };
}

/** The same, stepping an <img> strip (frames * 100% wide) with a transform. */
export const stripKeyframes = (name: string, frames: number, steps: readonly FrameStep[]) =>
    sequenceKeyframes(name, steps, "transform", (f) => `translateX(${(-(f * 100) / frames).toFixed(4)}%)`);
