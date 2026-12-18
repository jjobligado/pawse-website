/**
 * The three companions as sill sprites (see docs/design/SPRITES.md). Shared by the hero
 * and the closing download banner, so a cat behaves the same everywhere.
 *
 * Idle loops on its own, the way the app's cats do (cat-loops.ts); hover / tap plays the break sheet once.
 */

import { appLoop, breakSequence } from "./cat-loops";

const SPRITES = "/sprites";

export const CATS = {
    // Rest, then three loops, like the app (cat-loops.ts). Ginger sleeps and Tux sips on their focus strips;
    // Void sits on his idle strip. Hover or tap plays the break strip once, 0.1s a frame.
    ginger: {
        label: "Wake Ginger for a break",
        idle: { src: `${SPRITES}/ginger-body-focus-sheet.png`, frames: 4 },
        action: { src: `${SPRITES}/ginger-body-break-sheet.png`, frames: 9 },
        idleSequence: appLoop("ginger", "focus", 4),
        actionSequence: breakSequence(9),
    },
    tux: {
        label: "Give Tux a break",
        idle: { src: `${SPRITES}/tux-body-focus-sheet.png`, frames: 6 },
        action: { src: `${SPRITES}/tux-body-break-sheet.png`, frames: 10 },
        idleSequence: appLoop("tux", "focus", 6),
        actionSequence: breakSequence(10),
    },
    void: {
        label: "Give Void a break",
        idle: { src: `${SPRITES}/void-body-idle-sheet.png`, frames: 5 },
        action: { src: `${SPRITES}/void-body-break-sheet.png`, frames: 7 },
        idleSequence: appLoop("void", "idle", 5),
        actionSequence: breakSequence(7),
    },
} as const;
