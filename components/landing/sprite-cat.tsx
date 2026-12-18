"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { type FrameStep, stripKeyframes } from "./cat-loops";

/**
 * A pixel-art companion drawn from horizontal sprite sheets (see docs/design/SPRITES.md).
 *
 * - Idle: loops on its own as soon as the cat appears. It holds the first frame,
 *   then plays the rest (a blink / glance), so it reads as calm, not twitchy.
 * - Action: hover with a mouse, or click / tap / Enter, plays the action sheet
 *   once from the start, then returns to idle. It always finishes, even if the
 *   pointer leaves mid-way, and a new hover is needed to play it again.
 * - Ambient (interactive={false}): no hover, click or focus; the cat is pure
 *   decoration and only loops its idle animation (the action never plays).
 * - Reduced motion: shows the first idle frame and never animates.
 *
 * Frames are stepped with a CSS transform on an <img> strip inside a clipping
 * box: compositor-only, and crisp at any size thanks to `pixelated`. Keep the
 * box at whole multiples of the frame size (64 → 64 / 128 / 192px).
 */

export type { FrameStep };

export interface SpriteSheet {
    src: string;
    frames: number;
}

interface SpriteCatProps {
    idle: SpriteSheet;
    action: SpriteSheet;
    /** Accessible name of the button, e.g. "Play with Ginger". */
    label: string;
    /** How long the idle sheet rests on its first frame before each blink. */
    idleHoldMs?: number;
    /** Duration of each non-held frame. */
    frameMs?: number;
    /** Overrides the default idle (hold frame 0, then play the rest). */
    idleSequence?: readonly FrameStep[];
    /** Overrides the default action (every frame once, `frameMs` each). */
    actionSequence?: readonly FrameStep[];
    /** Size (and any positioning) utilities for the square box. */
    className?: string;
    /**
     * false: an ambient cat with no hover, click or focus (and hidden from
     * assistive tech) that only loops its idle animation. Defaults to true.
     */
    interactive?: boolean;
}

function useReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReduced(query.matches);
        update();
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, []);
    return reduced;
}

export default function SpriteCat({
    idle,
    action,
    label,
    idleHoldMs = 2600,
    frameMs = 130,
    idleSequence,
    actionSequence,
    className = "",
    interactive = true,
}: SpriteCatProps) {
    const [playing, setPlaying] = useState(false);
    const reducedMotion = useReducedMotion();
    // Unique, stable animation names per sheet and role
    // (Void uses one sheet for both, hence the -idle / -action suffix.)
    const idleName = `sprite${idle.src.replace(/\W+/g, "-")}-idle`;
    const actionName = `sprite${action.src.replace(/\W+/g, "-")}-action`;

    const idleAnim = stripKeyframes(
        idleName,
        idle.frames,
        idleSequence ?? [
            { frame: 0, ms: idleHoldMs },
            ...Array.from({ length: idle.frames - 1 }, (_, i) => ({ frame: i + 1, ms: frameMs })),
        ],
    );
    // The action holds its last frame for one beat, then the idle loop takes over.
    const actionAnim = stripKeyframes(
        actionName,
        action.frames,
        actionSequence ?? Array.from({ length: action.frames }, (_, i) => ({ frame: i, ms: frameMs })),
    );

    const playingRef = useRef(false);
    const play = useCallback(() => {
        if (reducedMotion || playingRef.current) return;
        playingRef.current = true;
        setPlaying(true);
    }, [reducedMotion]);

    const handleActionEnd = () => {
        playingRef.current = false;
        setPlaying(false);
    };

    const stripStyle = (frames: number): CSSProperties => ({
        width: `${frames * 100}%`,
        height: "100%",
        maxWidth: "none",
    });

    const strips = (
        <>
            <style>{idleAnim.css + actionAnim.css}</style>
            {/* Idle strip: always rendered; hidden while the action plays */}
            {/* eslint-disable-next-line @next/next/no-img-element -- sprite strips are tiny, pixel-exact and must not be resampled */}
            <img
                src={idle.src}
                alt=""
                aria-hidden="true"
                draggable={false}
                width={idle.frames * 64}
                height={64}
                className={`absolute left-0 top-0 [image-rendering:pixelated] ${playing ? "invisible" : ""}`}
                style={{
                    ...stripStyle(idle.frames),
                    animation: reducedMotion
                        ? "none"
                        : `${idleName} ${idleAnim.durationMs}ms step-end infinite`,
                }}
            />
            {/* Action strip: preloaded with the page so the first hover never flickers */}
            {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
            <img
                src={action.src}
                alt=""
                aria-hidden="true"
                draggable={false}
                width={action.frames * 64}
                height={64}
                onAnimationEnd={handleActionEnd}
                className={`absolute left-0 top-0 [image-rendering:pixelated] ${playing ? "" : "invisible"}`}
                style={{
                    ...stripStyle(action.frames),
                    animation: playing ? `${actionName} ${actionAnim.durationMs}ms step-end 1 forwards` : "none",
                }}
            />
        </>
    );

    if (!interactive) {
        return (
            <div aria-hidden="true" className={`relative block overflow-hidden select-none pointer-events-none ${className}`}>
                {strips}
            </div>
        );
    }

    return (
        <button
            type="button"
            aria-label={label}
            // Mouse hover only: touch browsers fire a fake pointerenter on tap, and the click below already covers that.
            onPointerEnter={(e) => {
                if (e.pointerType === "mouse") play();
            }}
            onClick={play}
            className={`relative block overflow-hidden cursor-pointer select-none rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`}
        >
            {strips}
        </button>
    );
}
