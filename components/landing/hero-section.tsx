"use client";

import { useEffect, useRef, useState } from "react";
import { otherDownloads, usePlatform } from "@/hooks/use-platform";
import { useSendToDesktop } from "@/hooks/use-send-to-desktop";
import { buttonClasses, buttonLabelClasses } from "@/components/ui/button";
import { Laptop, PixelArt, SillPlant, WindowFrame, WindowSill, WindowSky } from "./hero-scene";
import { PAW } from "./paw-art";
import LaptopDesktop from "./laptop-desktop";
import LaptopPopouts from "./laptop-popouts";
import DeskItems from "./desk-items";
import { laptopShow } from "./laptop-show";
import DoneWord from "./done-word";
import { OsIcon } from "./download-options";
import { jumpTo, onSmoothScroll } from "@/lib/smooth-scroll";
import { motionReady } from "@/lib/motion";

/**
 * Holding the scene: the window, the laptop and the desk sit in one "stage" that
 * CSS holds with position: sticky from half a landing in until the lean is over
 * (--travel is the scroll it is held for). The browser holds it in step with the
 * page by itself, even while this script is busy; the script only adds the
 * differences from that straight hold, which ease it in and out and move the
 * desk and the window. Through the lean those differences don't change at all.
 *
 * Desk landing, with no hard stops: every speed change is gradual (see smoothRamp).
 * L = the section's `--land`. Two equal sin² ramps, offset by half:
 *
 * - Lowering (scroll start → start + 2L): the laptop is lowered by L.
 * - Rest (start + L → start + 3L): laptop and desk together trail the scroll by L,
 *   into space reserved under the desk.
 *
 * Their speeds add up to exactly the scroll's while they overlap, so: the laptop
 * eases to a standstill with the scene centred on screen (first L), stays still
 * while the desk rises and slows into it, touching down just as the desk stops
 * (second L), then laptop and desk ease back into the scroll together (last L).
 *
 * Depth comes from one "camera" shared by the desk, the mat and the laptop's
 * keyboard deck (--cam distance, --pitch angle). It tilts down toward the desk as
 * the laptop is set down (DESK_PITCH_FROM → TO), so the desk and the keyboard swing
 * into view together. While in the air the laptop is held front-up (APPROACH_TILT,
 * degrees: the deck tips away and the lid leans back), levelling out exactly at
 * contact; it also shrinks a touch as it moves away from you (LAND_SHRINK). Its
 * shadow lies on the mat and sharpens as it comes down. The window, being farther
 * away, trails behind (WINDOW_LAG of the lowering). The motion follows the
 * scroll position alone, so scrolling stays smooth through the contact point at
 * any speed, and scrolling back plays it in reverse.
 *
 * Soft landing: just past touch-down the laptop presses into the felt (the mat
 * sinks a touch under it and the contact shadow spreads), then rises back with
 * one small rebound (landingDip). That is scroll-driven too. The one timed part
 * is a puff of pixel dust from under the laptop's front edge and corners, played
 * once as it touches down while scrolling down (re-armed once you scroll back up
 * past most of the landing).
 *
 * Leaning in: once the laptop has landed, the scene holds still on screen (the
 * page keeps scrolling into space reserved under the desk, --lean-pin) while
 * the camera settles, as if you sat down at the desk: its angle drops toward
 * eye level (--pitch rises to --pitch-end, the same on every screen) and it moves a little closer (the
 * desk and the laptop grow by up to LEAN_ZOOM, kept centred and never more than
 * still fits between the header and the bottom of the screen). Only once the
 * lean is complete does the desk ease back into the scroll, on to How It Works. Nothing is offset by hand: the desk
 * tilts as one real surface, so its back compresses most, the front edge
 * hardly moves, the light patch and the shadows foreshorten with it, and the
 * laptop rides on the spot of the mat it rests on (hingeShift). The window,
 * farther away, keeps its own slower motion.
 */
/**
 * Share (0–1) of an offset applied at progress t (0–1). Its rate follows sin²: it
 * starts at zero, peaks mid-way, and returns to zero. Spread over twice the
 * offset's length, the peak rate equals the scroll, so the element slows to a
 * standstill for an instant and never jolts in or out of it.
 */
function smoothRamp(t: number): number {
    const c = Math.min(Math.max(t, 0), 1);
    return c - Math.sin(2 * Math.PI * c) / (2 * Math.PI);
}
const APPROACH_TILT = 4;
const LAND_SHRINK = 0.04;
/**
 * Fallback camera angles (degrees) for the landing; the section sets them per
 * screen size (--pitch-from / --pitch-to). Smaller screens look down at the desk
 * less steeply, so the desk and the keyboard still have room to show.
 */
const DESK_PITCH_FROM = 76;
const DESK_PITCH_TO = 68;
const WINDOW_LAG = 0.3;

/** --cam as a multiple of the laptop's width (keep in step with the section's --cam). */
const CAM_PER_WIDTH = 2.4;
/**
 * Approximate height of the deck's front face, which hangs below its front edge,
 * and how much of the contact shadow shows past it, fading out onto the mat. As
 * shares of the laptop's width (8px and 10px on the 720px desktop laptop they
 * were tuned on), so the laptop sits on the mat in the same place at every size.
 */
const DECK_FACE_PER_WIDTH = 8 / 720;
const SHADOW_LIP_PER_WIDTH = 10 / 720;
/** How far (px) below the first screen the desk starts, so none of it shows before scrolling. */
const DESK_HIDDEN_MARGIN = 8;
/**
 * How far back from the desk's front the mat lies (× the laptop's width, along the
 * desk top), leaving bare wood in front of it. The laptop lands on the mat, so the
 * desk starts lower by what that depth covers on screen at the landed angle
 * (MAT_BACK_SEEN), and the laptop sits further back with it.
 */
const MAT_BACK = 0.16;
const MAT_BACK_SEEN = 0.056;
/** How far toward the viewer (× the laptop's width, on the mat) the shadow falls when the laptop is highest. */
const SHADOW_THROW = 0.12;
/** At rest: how far toward the viewer the soft shadow reaches (× the laptop's width). */
const SHADOW_REST_THROW = 0.02;
/** How much wider than the laptop's base its shadow reaches (penumbra). */
const SHADOW_SPREAD = 1.04;
/** Fallback shortest landing, as a share of the laptop's width; the section sets it per screen size (--land-min, longer on phones). */
const MIN_LAND_PER_WIDTH = 0.45;
/** An element's layout width, ignoring transforms. */
const rect0Width = (el: HTMLElement) => el.offsetWidth;
/**
 * Soft landing (see landingDip). The lowering eases out, so the laptop looks
 * settled a little before the ramp's end: it "touches down" once it is within
 * CONTACT_GAP px of the mat (see contactProgress). The press lasts DIP_SPAN of
 * landing progress and goes DIP_DEPTH deep (× the laptop's width); the mat
 * sinks MAT_SINK of that (0: the mat rests on the desk and never moves relative to it).
 */
const CONTACT_GAP = 4;
const DIP_SPAN = 0.16;
const DIP_DEPTH = 0.006;
const MAT_SINK = 0;
/** Camera angles measured along the lean, for keeping the deck over its footprint on the mat. */
const FOOT_STEPS = 12;
/** How much of the deck's creep over the mat is taken out during the lean (1: all of it, but the deck narrows too much). */
const DECK_FOLLOW = 0.4;
/**
 * Leaning in (see the header): how much closer the camera comes (the desk and
 * laptop grow by this share), and how long the lean lasts after touch-down,
 * as LEAN_HOLD of one landing length plus this share of the screen's height. It ends at the
 * section's --pitch-end (degrees, the same for every screen size).
 */
const LEAN_ZOOM = 0.1;
/**
 * Narrow screens (below lg) show the same desk as the desktop, in the same
 * proportions, so it is wider than the screen: the scene starts scaled down to
 * fit (the camera a step further back) and, leaning in, comes in close until the
 * laptop fills LAPTOP_FILL of the width or the scene SCENE_FILL of the height
 * (at most MAX_ZOOM), letting the desk's ends go off the sides.
 */
const NARROW_MAX = 1023;
const LAPTOP_FILL = 0.9;
const SCENE_FILL = 0.9;
const MAX_ZOOM = 1.6;
const LEAN_SCREENS = 0.5;
/** How much of that length the scene is held for: short, so it never feels stuck. */
const LEAN_HOLD = 0.4;
/** Room (px) kept clear above and below the desk scene while it is held for the lean. */
const SCENE_MARGIN = 12;
const PITCH_END = 77;

/** Landing progress below which the dust puff re-arms (after scrolling back up). */
const PUFF_REARM = 0.8;
/**
 * The dust puff and the laptop show (laptop-show) are for a visitor who is
 * looking: while the page scrolls faster than FAST_SCROLL (px per ms) they are
 * passing by. The show starts once it has been slower than that for SHOW_SETTLE
 * ms, so it never starts up in the middle of a fling.
 */
const FAST_SCROLL = 1.2;
const SHOW_SETTLE = 180;
/** Landing progress below touch-down at which the laptop counts as lifted off (so a tiny scroll back doesn't pause it). */
const LIFT_GAP = 0.02;
/** Share of the laptop on screen for its show to run (it pauses below this). */
const SHOW_VISIBLE = 0.35;

/**
 * The landing progress at which the laptop is within CONTACT_GAP px of the mat.
 * Near its end smoothRamp leaves 1 − (4π²/6)·(1 − t)³ of the way to go, so that
 * is solved for t.
 */
function contactProgress(land: number): number {
    return land > 0 ? 1 - Math.cbrt(CONTACT_GAP / (((4 * Math.PI * Math.PI) / 6) * land)) : 1;
}

/**
 * The press into the felt and its rebound, as a share of DIP_DEPTH, at landing
 * progress u (unclamped), starting at touch-down (`from`): one smooth hump
 * down, one small one back up (a third as high), then 0.
 */
function landingDip(u: number, from: number): number {
    const x = (u - from) / DIP_SPAN;
    if (x <= 0 || x >= 1) return 0;
    return x < 0.55 ? Math.sin((Math.PI * x) / 0.55) : -0.35 * Math.sin((Math.PI * (x - 0.55)) / 0.45);
}

/**
 * The dust puffed from under the laptop: felt fuzz and a little desk dust.
 * Each grain starts on the deck's front edge (x: % across it) or up its sides
 * (y: % of the deck's height above the front edge), and drifts out and up by
 * dx/dy, with size s (both in % of the laptop's width), after d ms. The left
 * half is listed; the right half mirrors it.
 */
const DUST_COLORS = ["#B4C4D3", "#93A7BB", "#CDBBA2", "#E8EEF3"];
const DUST_LEFT = [
    { x: -2, y: 70, dx: -3, dy: -3, s: 1, d: 60, c: 0 },
    { x: -1, y: 45, dx: -4.5, dy: -2, s: 1.4, d: 20, c: 1 },
    { x: 0, y: 25, dx: -5.5, dy: -4, s: 1.2, d: 0, c: 3 },
    { x: 1, y: 10, dx: -4, dy: -6.5, s: 1.6, d: 10, c: 0 },
    { x: 3, y: 2, dx: -6, dy: -1.5, s: 1, d: 40, c: 2 },
    { x: 6, y: 0, dx: -2.5, dy: -7.5, s: 1.3, d: 30, c: 1 },
    { x: 11, y: 0, dx: -3.5, dy: -4, s: 0.9, d: 70, c: 3 },
    { x: 17, y: 0, dx: -1.5, dy: -6, s: 1.2, d: 50, c: 0 },
    { x: 26, y: 0, dx: -2, dy: -3, s: 0.9, d: 90, c: 2 },
    { x: 36, y: 0, dx: -0.5, dy: -4.5, s: 1, d: 60, c: 1 },
];
const DUST = DUST_LEFT.flatMap((g) => [g, { ...g, x: 100 - g.x, dx: -g.dx, d: g.d + 25, c: (g.c + 1) % DUST_COLORS.length }]);

/** The sticky header's height: "middle of the screen" means the middle of what's visible below it. */
const HEADER_HEIGHT = 64;

// "Done"'s colour (--hero-done-sky) and the window's light on the wall
// (--wall-light, --wall-a) come per time of day from lib/sky-phase.ts.

/**
 * Light through one open casement's glass: dimmer than the open air, crossed by
 * its glazing bars (1 upright, 2 across). The bars' shadows are soft and still
 * let some light round them, so they never read as holes.
 */
const PANE_LIGHT =
    "h-full flex-[22] bg-[rgb(var(--wall-light)/0.6)] [mask-image:linear-gradient(90deg,#000_46%,rgb(0_0_0/0.08)_49%,rgb(0_0_0/0.08)_51%,#000_54%),linear-gradient(180deg,#000_30%,rgb(0_0_0/0.08)_32.5%,rgb(0_0_0/0.08)_34%,#000_36.5%,#000_63.5%,rgb(0_0_0/0.08)_66%,rgb(0_0_0/0.08)_67.5%,#000_70%)] [mask-composite:intersect]";

/** The window's shape in light, widening toward the viewer as the light spreads from the window. */
function LightShape() {
    return (
        <div className="absolute inset-0 flex [clip-path:polygon(8%_0,92%_0,100%_100%,0_100%)]">
            <div className={PANE_LIGHT} />
            <div className="h-full flex-[56] bg-[rgb(var(--wall-light))]" />
            <div className={PANE_LIGHT} />
        </div>
    );
}

/**
 * How soft the light's edges are, from the back of the patch (near the window:
 * fairly crisp) to the front (far from it: wide and soft). Blurs are stretched
 * front-to-back (SVG filters, see DeskLightFilters) because the desk's tilt
 * squashes them that way. Each layer shows over its own stretch of the patch.
 */
const LIGHT_LAYERS = [
    { filter: "[filter:url(#desk-light-near)]", mask: "[mask-image:linear-gradient(180deg,#000_15%,transparent_45%)]" },
    { filter: "[filter:url(#desk-light-mid)]", mask: "[mask-image:linear-gradient(180deg,transparent_15%,#000_45%,#000_55%,transparent_85%)]" },
    { filter: "[filter:url(#desk-light-far)]", mask: "[mask-image:linear-gradient(180deg,transparent_55%,#000_85%)]" },
];

/** The blurs WindowLight's layers use: horizontal and front-to-back deviations, in px. */
function DeskLightFilters() {
    const blurs = { near: "1.5 4", mid: "5 14", far: "12 32" };
    return (
        <svg aria-hidden="true" width="0" height="0" className="absolute">
            <defs>
                {Object.entries(blurs).map(([name, dev]) => (
                    <filter key={name} id={`desk-light-${name}`} x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation={dev} />
                    </filter>
                ))}
            </defs>
        </svg>
    );
}

/**
 * The window's light lying on a desk surface (the desk top, or the mat on it).
 * Built to read as light, not as a shape laid on the desk:
 * - it brightens what is under it (an overlay blend), so the wood grain shows through;
 * - its edges are crisp near the window and soften as they reach toward you;
 * - it spreads wider toward you, and fades out with distance;
 * - a faint glow spills around it.
 * It slides opposite the sun or moon (--body-t, like the wall light) and slants
 * with it, and takes the time of day's tint (--wall-light: warm by day,
 * blue-white at night) and strength (--wall-a). The geometry (--lp-*) is set
 * once on the desk, so the copy on the mat lines up with the desk top's;
 * `top` places this copy on its own surface.
 */
function WindowLight({ top, surface }: { top: string; surface: "wood" | "felt" }) {
    const wood = surface === "wood";
    return (
        <div
            className={`absolute left-1/2 w-[var(--lp-w)] h-[var(--lp-h)] [mask-image:linear-gradient(180deg,#000,rgb(0_0_0/0.6)_55%,transparent)] ${wood ? "mix-blend-overlay" : ""}`}
            style={{
                top,
                transform: "translateX(calc(-50% + var(--lp-x))) skewX(var(--lp-skew))",
                opacity: `calc(var(--wall-a) * ${wood ? 3 : 1.4})`,
            }}
        >
            {/* The glow spilling around the patch */}
            <div className="absolute -inset-x-[18%] -top-[6%] bottom-0 bg-[radial-gradient(ellipse_50%_55%_at_50%_35%,rgb(var(--wall-light)/0.35),transparent)]" />
            {LIGHT_LAYERS.map((layer, i) => (
                <div key={i} data-light-layer className={`absolute inset-0 ${layer.filter} ${layer.mask}`}>
                    <LightShape />
                </div>
            ))}
        </div>
    );
}

const CAST_SHADOW =
    "absolute inset-0 bg-[radial-gradient(closest-side,rgb(40_20_10/0.34),rgb(40_20_10/0.18)_55%,transparent)] will-change-[opacity]";

/**
 * The table under the desk top, as in the launch video: a two-drawer apron on
 * the tops of its tapered legs, fading into the page (there is no floor). Sizes
 * are shares of the desk's width (cqw of this box), so it keeps its shape.
 */
function TableBase() {
    return (
        <div className="absolute inset-x-0 top-[calc(100%_+_clamp(10px,1.7cqw,24px))] h-0 [container-type:inline-size]">
            <div data-desk-legs className="absolute inset-x-0 top-0 h-[15cqw] [mask-image:linear-gradient(180deg,#000_55%,transparent)]">
                {/* Back legs first, a little darker, then the front pair */}
                {([["back", "left", "15.8cqw"], ["back", "right", "15.8cqw"], ["front", "left", "3.1cqw"], ["front", "right", "3.1cqw"]] as const).map(([row, side, inset]) => (
                    <div
                        key={row + side}
                        className={`wood-v [--wood:#7C5434] absolute top-[calc(8cqw_-_6px)] bottom-0 ${row === "back" ? "w-[7.5cqw] brightness-[0.8]" : "w-[9.2cqw]"} ${
                            // Inside taper: the outer edge stays plumb, the inner face narrows toward the floor
                            side === "left" ? "[clip-path:polygon(0_0,100%_0,86%_100%,0_100%)]" : "[clip-path:polygon(0_0,100%_0,100%_100%,14%_100%)]"
                        }`}
                        style={{ [side]: inset }}
                    >
                        {/* A lit bevel on the outer edge, the inner side face in shade */}
                        <div className={`absolute inset-0 bg-[linear-gradient(90deg,rgb(255_226_196/0.3)_0_2px,rgb(30_14_4/0.42)_2px_3px,transparent_3px_74%,rgb(30_14_4/0.55)_74%_calc(74%_+_2px),rgb(30_14_4/0.3)_calc(74%_+_2px)_calc(100%_-_2px),rgb(30_14_4/0.5)_calc(100%_-_2px))] ${side === "right" ? "-scale-x-100" : ""}`} />
                        {/* The apron's shadow */}
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(30_14_4/0.6)_0,rgb(30_14_4/0.22)_34px,transparent_80px)]" />
                    </div>
                ))}
                {/* Apron, with its two drawers */}
                <div className="wood-h [--wood:#7C5434] absolute inset-x-[1.4%] top-0 h-[8cqw] shadow-[inset_0_10px_12px_-6px_rgb(30_14_4/0.55),0_6px_8px_-4px_rgb(30_14_4/0.35)]">
                    {["left-[6.8%]", "left-[50.6%]"].map((x) => (
                        <div key={x} className={`absolute ${x} w-[42.6%] inset-y-[15%] rounded-[4px] shadow-[inset_0_0_0_1px_rgb(30_14_4/0.42),inset_0_1px_0_rgb(255_226_196/0.18),inset_0_-3px_4px_rgb(30_14_4/0.16)]`}>
                            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[8.5cqw] h-[max(3px,0.7cqw)] rounded-full bg-[#4E3121] shadow-[0_1px_0_rgb(255_226_196/0.3),inset_0_1px_1px_rgb(0_0_0/0.35)]" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function HeroSection() {
    const sectionRef = useRef<HTMLElement>(null);
    const laptopParallaxRef = useRef<HTMLDivElement>(null);
    const laptopShadowRef = useRef<HTMLDivElement>(null);
    const castShadowRef = useRef<HTMLDivElement>(null);
    const dustRef = useRef<HTMLDivElement>(null);
    const deskRef = useRef<HTMLDivElement>(null);
    const deskEdgeRef = useRef<HTMLDivElement>(null);
    const windowRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const glassRef = useRef<HTMLDivElement>(null);
    const { copied, sendToDesktop } = useSendToDesktop();
    const [platformsOpen, setPlatformsOpen] = useState(false);
    const platformsTriggerRef = useRef<HTMLButtonElement>(null);
    const platformsListRef = useRef<HTMLDivElement>(null);
    const {
        platform: detectedPlatform,
        config: platformInfo,
        isMobile,
    } = usePlatform();

    // The Other platforms list is a native popover, so it renders in the browser's
    // top layer: above the laptop and the window without changing how either of them
    // stacks. The browser handles click-outside and Escape; this keeps React's state
    // in sync and pins the list under its trigger while open.
    useEffect(() => {
        const list = platformsListRef.current;
        if (!list) return;
        const onToggle = (e: Event) => setPlatformsOpen((e as ToggleEvent).newState === "open");
        // Tabbing past the last platform link closes the list.
        const onFocusOut = (e: FocusEvent) => {
            const next = e.relatedTarget as Node | null;
            if (next && !list.contains(next) && next !== platformsTriggerRef.current) list.hidePopover();
        };
        list.addEventListener("toggle", onToggle);
        list.addEventListener("focusout", onFocusOut);
        return () => {
            list.removeEventListener("toggle", onToggle);
            list.removeEventListener("focusout", onFocusOut);
        };
    }, []);

    useEffect(() => {
        if (!platformsOpen) return;
        const list = platformsListRef.current;
        const trigger = platformsTriggerRef.current;
        if (!list || !trigger) return;
        let frame = 0;
        const place = () => {
            frame = 0;
            const r = trigger.getBoundingClientRect();
            // Once the trigger slides under the sticky header, close rather than float over it.
            if (r.bottom < HEADER_HEIGHT) {
                list.hidePopover();
                return;
            }
            const half = list.offsetWidth / 2;
            const center = Math.min(Math.max(r.left + r.width / 2, half + 16), window.innerWidth - half - 16);
            list.style.top = `${r.bottom + 10}px`;
            list.style.left = `${center - half}px`;
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(place);
        };
        place();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
        };
    }, [platformsOpen]);

    // Parallax writes transforms straight to the DOM via refs, so scrolling never
    // re-renders this component. Updates stop once the hero is scrolled out of range.
    useEffect(() => {
        // With reduced motion, or in lite mode (lib/motion), nothing moves (--land is 0
        // and the sky stays put), but the deck is still fitted to the desk below.
        const reduceMotion = !motionReady();
        // The laptop show (laptop-show): on a still page it is simply already done.
        if (reduceMotion) laptopShow.settle();

        let frame = 0;
        let lastScroll = -1;
        // The dust puff: the last landing progress seen, and whether it may play again.
        let lastProgress = Number.NaN;
        let puffArmed = true;
        // The pending start of the laptop show, waiting for the scroll to slow, and
        // when the scroll was last read.
        let showTimer = 0;
        let lastTime = 0;
        let showing = false;
        const cancelShow = () => {
            if (showTimer) window.clearTimeout(showTimer);
            showTimer = 0;
        };
        // Landing progress at touch-down (see contactProgress), set with the landing.
        let touchDown = 1;
        // How far the laptop is lowered onto the desk (the section's --land; 0 on phones).
        let land = 0;
        // Scroll position where the lowering begins (chosen so the scene is centred
        // while the laptop stands still).
        let start = 0;
        // The desk's vanishing point, measured from the laptop's hinge with the laptop
        // landed; the keyboard deck shares it so both recede toward the same spot.
        let vanish = 0;
        // The landing camera angles for this screen size (see DESK_PITCH_FROM).
        let pitchFrom = DESK_PITCH_FROM;
        let pitchTo = DESK_PITCH_TO;
        // The desk's camera distance (--cam, px); the deck's camera sits twice as far back.
        let cam = 0;
        // Leaning in: degrees gained; how far back along the mat (px, before the tilt)
        // the laptop's hinge rests; the desk's half-height (its camera's centre, above
        // its front edge); and where the hinge sits in the desk's box, landed (px from its top).
        let pitchLean = PITCH_END - DESK_PITCH_TO;
        let hingeDepth = 0;
        let deskHalf = 0;
        let deskAnchor = 0;
        // The lean's scroll length (px; the scene is held still over it), how much the
        // scene is scaled at touch-down and after the lean (see baseZoom), the landed laptop's
        // height and the desk's front edge below the hinge (px), to keep it centred.
        let leanPin = 0;
        // The scene's scale at touch-down (below 1 where the whole desk must shrink to
        // fit a narrow screen) and at the end of the lean.
        let baseZoom = 1;
        let endZoom = 1;
        let laptopHeight = 0;
        // The deck's depth and where its landed front edge sits below the hinge (laptop units).
        let deckDepth = 0;
        let deckFrontY = 0;
        // How deep the laptop's footprint looks on the mat (px, as measured) at evenly spaced camera angles from the landed
        // one to the end of the lean, and how far the deck's front sits short of its front (px): see deckPitchFor.
        let footDrops: number[] = [];
        let deckFrontGap = 0;
        let edgeBelow = 0;
        // The landed keyboard deck's width (the laptop's widest part), px.
        let landedDeckW = 0;
        /**
         * Height on screen (px, up is negative) of a point `h` px back along the
         * mat, relative to the mat's front edge, with the desk tilted by `deg`: the
         * mat turns about its front edge, under the desk's camera (distance cam,
         * centred deskHalf above the edge).
         */
        const matHeight = (h: number, deg: number) => {
            const r = (deg * Math.PI) / 180;
            return -deskHalf + (-h * Math.cos(r) + deskHalf) * (cam / (cam + h * Math.sin(r)));
        };
        /** How far (px) the hinge's resting spot moves down the screen as the desk tilts from the landed angle to `deg`. */
        const hingeShift = (deg: number) => (hingeDepth > 0 ? matHeight(hingeDepth, deg) - matHeight(hingeDepth, pitchTo) : 0);
        /**
         * Where the deck's perspective origin goes (px below the hinge, in the
         * laptop's units at scale sc) so that its sides recede toward the same
         * vanishing point as the desk's. A plane tilted back by θ under a camera at
         * distance d recedes toward a point d·cot θ above that camera's origin; the
         * desk's origin is its centre (vanish), the deck's camera is at 2·cam.
         */
        /**
         * How far back the deck's camera sits (in cams: 2 at touch-down) so that its front edge stays over the same
         * spot of the mat as the desk tilts. The deck has its own, farther camera, so at the desk's own angle its depth
         * would foreshorten less than the mat's and the laptop would creep forward over the mat; a nearer camera
         * foreshortens it more (1, the mat's own camera, matches the mat). The deck's angle and vanishing point stay
         * the desk's. Bisected, the front edge being steady in the distance.
         */
        const deckFarFor = (deskPitch: number, sc: number, shift: number) => {
            const at = pitchLean > 0 ? Math.min(Math.max((deskPitch - pitchTo) / pitchLean, 0), 1) * FOOT_STEPS : 0;
            const k = Math.min(Math.floor(at), FOOT_STEPS - 1);
            const drop = footDrops[k] + (footDrops[k + 1] - footDrops[k]) * (at - k);
            const r = (deskPitch * Math.PI) / 180;
            const front = (c: number) => {
                const far = c * cam;
                const o = deckOrigin(deskPitch, deskPitch, sc, shift, c);
                return o + (deckDepth * Math.cos(r) - o) * (far / (far - deckDepth * Math.sin(r)));
            };
            // Only part of the way from where the deck's own camera puts its front edge to the footprint's: all the
            // way, the deck's front narrowed visibly (it is nearer the camera than the mat), and a few px of creep
            // along the mat isn't noticed. DECK_FOLLOW is how much of the gap is closed.
            const target = front(2) + DECK_FOLLOW * ((drop - deckFrontGap) / sc - front(2));
            let lo = 1.05;
            let hi = 4;
            const rising = front(hi) > front(lo);
            for (let i = 0; i < 30; i++) {
                const mid = (lo + hi) / 2;
                if (front(mid) < target === rising) lo = mid;
                else hi = mid;
            }
            return (lo + hi) / 2;
        };
        const deckOrigin = (deskPitch: number, deckPitch: number, sc: number, shift = 0, cams = 2) => {
            const cot = (deg: number) => 1 / Math.tan((deg * Math.PI) / 180);
            return (vanish - shift - cam * cot(deskPitch)) / sc + cams * cam * cot(deckPitch);
        };
        // The per-frame camera variables go on just the elements that read them. Set on
        // the section (or the whole laptop), every change re-styled everything inside,
        // which cost tens of milliseconds a frame.
        const inHero = (selector: string) => sectionRef.current?.querySelectorAll<HTMLElement>(selector) ?? [];
        const pitched = inHero("[data-pitch]");
        const setPitch = (value: string) => pitched.forEach((el) => el.style.setProperty("--pitch", value));
        const deckCamera = inHero("[data-deck-camera]")[0];
        const readLand = () => {
            const section = sectionRef.current;
            const laptop = laptopParallaxRef.current;
            const desk = deskRef.current;
            const edge = deskEdgeRef.current;
            // Start from the section's own --land (an earlier pass may have raised it).
            section?.style.removeProperty("--land");
            section?.style.removeProperty("--shadow-scale");
            // Measure the stage where the page puts it, not where sticky holds it.
            const stage = stageRef.current;
            if (stage) {
                stage.style.position = "relative";
                stage.style.top = ""; // an offset moves a relative box too
            }
            const stageTop = stage ? stage.getBoundingClientRect().top + window.scrollY : 0;
            const styles = section ? getComputedStyle(section) : null;
            land = styles ? parseFloat(styles.getPropertyValue("--land")) || 0 : 0;
            pitchFrom = styles ? parseFloat(styles.getPropertyValue("--pitch-from")) || DESK_PITCH_FROM : DESK_PITCH_FROM;
            pitchTo = styles ? parseFloat(styles.getPropertyValue("--pitch-to")) || DESK_PITCH_TO : DESK_PITCH_TO;
            // Every screen size ends the lean at the same angle (--pitch-end), so the
            // settled desk looks the same everywhere, however steep its landing was.
            const pitchEnd = styles ? parseFloat(styles.getPropertyValue("--pitch-end")) || PITCH_END : PITCH_END;
            pitchLean = Math.max(pitchEnd - pitchTo, 0);
            if (laptop) {
                // Measure resting places without the scroll transforms on them,
                // with the desk at its landed camera angle.
                const laptopTransform = laptop.style.transform;
                const deskTransform = desk?.style.transform ?? "";
                const livePitch = pitched[0]?.style.getPropertyValue("--pitch") ?? "";
                laptop.style.transform = "none";
                const windowTransform = windowRef.current?.style.transform ?? "";
                if (windowRef.current) windowRef.current.style.transform = "none";
                if (desk) desk.style.transform = "none";

                // Always lower the laptop far enough that you can see it travel onto the desk.
                const landMin = rect0Width(laptop) * (parseFloat(styles?.getPropertyValue("--land-min") ?? "") || MIN_LAND_PER_WIDTH);
                if (!reduceMotion && section && land < landMin) {
                    land = landMin;
                    section.style.setProperty("--land", `${land.toFixed(1)}px`);
                }

                // The first screen shows only the window and the peeking laptop; the desk
                // slides up to meet the laptop once you scroll. Wherever the desk's far
                // edge would show at load (phones, tablets, short screens), lower it,
                // and the landing with it, until it starts just below the first screen.
                const deskTop = desk?.firstElementChild;
                if (!reduceMotion && section && deskTop) {
                    setPitch(`${pitchFrom}deg`);
                    const showing = window.innerHeight + DESK_HIDDEN_MARGIN - (deskTop.getBoundingClientRect().top + window.scrollY);
                    if (showing > 0) {
                        land += showing;
                        section.style.setProperty("--land", `${land.toFixed(1)}px`);
                    }
                }

                setPitch(`${pitchTo}deg`);
                const rect = laptop.getBoundingClientRect();

                const edgeBottom = edge ? edge.getBoundingClientRect().bottom + window.scrollY : 0;
                const deskRect = desk?.getBoundingClientRect();
                const footprint = laptopShadowRef.current?.getBoundingClientRect();
                vanish = deskRect ? deskRect.top + deskRect.height / 2 - rect.bottom - land : 0;
                cam = rect.width * CAM_PER_WIDTH;

                // The deck's depth, chosen so its front edge lands on the front of the
                // laptop's contact shadow: the laptop then sits on the mat, never past
                // the desk's edge. Solved from the deck's projection at the landed
                // angle (in the laptop's own units, which are scaled by LAND_SHRINK).
                if (footprint && footprint.height > 0) {
                    const sc = 1 - LAND_SHRINK;
                    const p = (pitchTo * Math.PI) / 180;
                    const far = 2 * cam;
                    const lip = SHADOW_LIP_PER_WIDTH * rect.width;
                    const face = DECK_FACE_PER_WIDTH * rect.width;
                    const y = (footprint.bottom - lip - face - (rect.bottom + land)) / sc;
                    const origin = deckOrigin(pitchTo, pitchTo, sc);
                    const depth = (y * far) / (far * Math.cos(p) + (y - origin) * Math.sin(p));
                    const clamped = Math.min(Math.max(depth, rect.width * 0.35), rect.width * 0.75);
                    if (Number.isFinite(clamped)) {
                        laptop.style.setProperty("--deck-aspect", `${rect.width.toFixed(1)} / ${clamped.toFixed(1)}`);
                        deckDepth = clamped;
                        deckFrontY = y;
                        // The shadows on the mat cover the same footprint.
                        section?.style.setProperty("--deck-depth", `${clamped.toFixed(1)}px`);
                    }

                    // The deck and the mat use different cameras, so a shadow as wide as
                    // the laptop on the mat looks narrower than the deck. Widen the shadows
                    // to the deck's front edge as it appears landed, plus a little penumbra.
                    const deckEl = laptop.querySelector<HTMLElement>("[data-laptop-deck]");
                    if (deckEl && deckCamera && footprint.width > 0) {
                        const prevPitch = deckCamera.style.getPropertyValue("--deck-pitch");
                        const prevVp = deckCamera.style.getPropertyValue("--vp");
                        deckCamera.style.setProperty("--deck-pitch", `${pitchTo}deg`);
                        deckCamera.style.setProperty("--vp", `${deckOrigin(pitchTo, pitchTo, sc).toFixed(1)}px`);
                        const deckWidth = deckEl.getBoundingClientRect().width * sc;
                        landedDeckW = deckWidth;
                        deckCamera.style.setProperty("--deck-pitch", prevPitch);
                        deckCamera.style.setProperty("--vp", prevVp);
                        const scale = (deckWidth * SHADOW_SPREAD) / footprint.width;
                        if (Number.isFinite(scale) && scale > 0) section?.style.setProperty("--shadow-scale", scale.toFixed(3));
                    }
                }

                // For leaning in: where the hinge rests on the mat (the back of the
                // laptop's footprint, measured before the tilt) and in the desk's box.
                const cast = castShadowRef.current;
                const mat = cast?.parentElement;
                hingeDepth = cast && mat ? mat.offsetHeight - cast.offsetTop + rect.width * MAT_BACK : 0;
                deskHalf = deskRect ? deskRect.height / 2 : 0;
                deskAnchor = deskRect ? rect.bottom + land - deskRect.top : 0;
                // The lean keeps the deck's front edge over the same spot of the mat. The mat's foreshortening is
                // measured, not modelled: how deep the footprint looks at each camera angle of the lean.
                footDrops = [];
                if (deckDepth > 0 && cast && pitchLean > 0) {
                    for (let i = 0; i <= FOOT_STEPS; i++) {
                        setPitch(`${pitchTo + (pitchLean * i) / FOOT_STEPS}deg`);
                        const box = cast.getBoundingClientRect();
                        footDrops.push(box.height);
                    }
                    setPitch(`${pitchTo}deg`);
                    deckFrontGap = footDrops[0] - deckFrontY * (1 - LAND_SHRINK);
                }

                // The lean holds the scene still, so it must fit the screen: grow it only
                // as far as it still fits between the header and the bottom, at the
                // final angle (where the laptop rides furthest down the mat).
                laptopHeight = rect.height * (1 - LAND_SHRINK);
                edgeBelow = edge ? edgeBottom - (rect.bottom + window.scrollY + land) : 0;
                leanPin = !reduceMotion && land > 0 ? LEAN_HOLD * (land + LEAN_SCREENS * window.innerHeight) : 0;
                section?.style.setProperty("--travel", `${land > 0 ? (2 * land + leanPin).toFixed(1) : 0}px`);
                const room = window.innerHeight - HEADER_HEIGHT - 2 * SCENE_MARGIN;
                const endShift = hingeShift(pitchTo + pitchLean);
                // The desk takes up the hinge's shift while the camera leans (the laptop stays put), so its legs end this much
                // higher than the page's layout expects: take it off the space reserved under the desk.
                section?.style.setProperty("--desk-lift", `${leanPin > 0 ? Math.max(endShift, 0).toFixed(1) : 0}px`);
                const sceneEnd = laptopHeight + edgeBelow - endShift;
                const deskWidth = deskRect?.width ?? 0;
                const across = window.innerWidth - 2 * SCENE_MARGIN;
                const ok = (v: number) => (Number.isFinite(v) && v > 0 ? v : 1);
                if (window.innerWidth <= NARROW_MAX) {
                    // Narrow: the whole desk fits at touch-down; leaning in, the laptop
                    // comes in close and the desk's ends go off the sides.
                    baseZoom = Math.min(1, ok(across / deskWidth), ok(room / (laptopHeight + edgeBelow)));
                    const close = Math.min(ok((LAPTOP_FILL * window.innerWidth) / landedDeckW), ok((SCENE_FILL * room) / sceneEnd), MAX_ZOOM);
                    endZoom = Math.max(close, baseZoom);
                } else {
                    // Wide (the desktop view): the desk stays whole, growing by up to
                    // LEAN_ZOOM while the scene fits between the header and the bottom.
                    baseZoom = 1;
                    endZoom = 1 + Math.min(Math.max(Math.min(ok(room / sceneEnd), ok(across / deskWidth)) - 1, 0), LEAN_ZOOM);
                }
                // No zoom during the lean: once the laptop has landed it stays the same size and in place, and only
                // the camera angle changes (the lean used to grow the scene by up to LEAN_ZOOM, or close in on narrow screens).
                endZoom = baseZoom;
                if (reduceMotion || land <= 0) baseZoom = endZoom = Math.min(baseZoom, 1);

                laptop.style.transform = laptopTransform;
                if (windowRef.current) windowRef.current.style.transform = windowTransform;
                if (desk) desk.style.transform = deskTransform;
                setPitch(livePitch);

                const top = rect.top + window.scrollY;
                const screenMiddle = HEADER_HEIGHT + (window.innerHeight - HEADER_HEIGHT) / 2;
                // The scene runs from the landed laptop's top to the desk's front edge.
                // The laptop stands still from start + L, having moved L/2 by then, so
                // start where that puts the scene's middle at the middle of the screen.
                const sceneMiddle = edge ? (top + land + edgeBottom) / 2 : top + land + rect.height / 2;
                start = Math.max(sceneMiddle - land - screenMiddle - land / 2, 0);
            }
            if (stage) {
                stage.style.position = "";
                // Held from half a landing in: the sticky offset is where it was on screen then.
                stage.style.top = land > 0 && !reduceMotion ? `${(stageTop - start - land / 2).toFixed(1)}px` : "";
            }
            touchDown = contactProgress(land);
            lastScroll = -1;
        };

        /**
         * Plays the dust puff along the deck's front edge. The deck is drawn in 3D,
         * so its edge is measured on screen now (once per puff) and mapped back into
         * the laptop's own (scaled-about-the-bottom) coordinates.
         */
        const puffDust = (laptop: HTMLElement, sc: number) => {
            const dust = dustRef.current;
            const deckEl = laptop.querySelector<HTMLElement>("[data-laptop-deck]");
            if (!dust || !deckEl || reduceMotion) return;
            const box = laptop.getBoundingClientRect();
            const deck = deckEl.getBoundingClientRect();
            dust.style.top = `calc(100% + ${((deck.top - box.bottom) / sc).toFixed(1)}px)`;
            dust.style.height = `${(deck.height / sc).toFixed(1)}px`;
            dust.style.left = `calc(50% + ${((deck.left - (box.left + box.width / 2)) / sc).toFixed(1)}px)`;
            dust.style.width = `${(deck.width / sc).toFixed(1)}px`;
            // Restart the animation even if it is still playing.
            dust.classList.remove("is-puffing");
            void dust.offsetWidth;
            dust.classList.add("is-puffing");
        };

        const apply = () => {
            frame = 0;
            const raw = Math.max(window.scrollY, 0);
            if (raw === lastScroll) return;
            const now = performance.now();
            const fast = lastScroll >= 0 && Math.abs(raw - lastScroll) / Math.max(now - lastTime, 16) > FAST_SCROLL;
            lastScroll = raw;
            lastTime = now;

            // Desk landing: the laptop eases to a near-standstill mid-screen while the
            // window scrolls away, then eases back into the scroll as the desk meets it.
            const laptop = laptopParallaxRef.current;
            if (!laptop) return;
            const unclamped = land > 0 ? (raw - start) / (2 * land) : 1;
            const progress = Math.min(Math.max(unclamped, 0), 1);
            const eased = smoothRamp(progress);
            // Soft landing: the press into the felt and its rebound, in px.
            const laptopWidth = cam / CAM_PER_WIDTH;
            const dip = land > 0 ? landingDip(unclamped, touchDown) : 0;
            const press = dip * DIP_DEPTH * laptopWidth;
            const lowered = land * eased;
            // Held front-up in the air, levelling out as it meets the mat.
            const approach = APPROACH_TILT * (1 - eased);
            // Scroll past touch-down (the scene is held still for the lean over leanPin).
            const after = raw - start - 2 * land;
            // Leaning in, over the held stretch.
            const leanC = leanPin > 0 ? Math.min(Math.max(after / leanPin, 0), 1) : 0;
            const lean = leanC * leanC * (3 - 2 * leanC);
            const pitch = pitchFrom - (pitchFrom - pitchTo) * eased + pitchLean * lean;
            // The desk's scale: baseZoom through the landing, growing to endZoom over
            // the lean. The laptop starts at its own size and shrinks to the desk's
            // scale as it lands (on wide screens baseZoom is 1, so it doesn't).
            const zoom = baseZoom + (endZoom - baseZoom) * lean;
            const fit = 1 + (baseZoom - 1) * eased;
            const laptopZoom = lean > 0 ? zoom : fit;
            const shift = lean > 0 ? hingeShift(pitch) : 0;
            // Keep the growing scene centred: the laptop's top rises as it grows and the
            // desk's front edge drops, so move the whole scene by half their difference.
            const grownTop = shift - laptopHeight * (zoom - 1);
            const grownBottom = shift + (edgeBelow - shift) * zoom - edgeBelow;
            // (While landing, it eases in with the laptop, so the first screen is untouched.)
            const centreAt = (z: number, sh: number) => -(sh - laptopHeight * (z - 1) + sh + (edgeBelow - sh) * z - edgeBelow) / 2;
            // The laptop stays where it landed while the camera leans: only the desk's perspective changes (the
            // desk takes up the hinge's shift instead, below), so the centring is held at its touch-down value.
            const centre = lean > 0 ? centreAt(baseZoom, 0) : (-(grownTop + grownBottom) / 2) * eased;
            // The rest: the desk rises and slows into the standing laptop; the two hold
            // still together through the lean (moving with the scroll), then ease back
            // into it. Rates match at every joint, so there is no jolt. The space they
            // trail into (land + leanPin) is reserved under the desk.
            let hold = 0;
            if (land > 0) {
                if (after <= 0) hold = land * smoothRamp((raw - start - land) / (2 * land));
                else if (after <= leanPin) hold = land / 2 + after;
                else hold = land / 2 + leanPin + land * (smoothRamp(0.5 + (after - leanPin) / (2 * land)) - 0.5);
            }
            // The stage is already held by CSS (sticky) for part of that.
            const held = land > 0 && !reduceMotion ? Math.min(Math.max(raw - start - land / 2, 0), 2 * land + leanPin) : 0;
            const drag = hold - held;
            const sc = 1 - eased * LAND_SHRINK;
            // Leaning in, the deck's camera follows the mat's foreshortening (see deckFarFor).
            const deckPitch = pitch + approach;
            const deckCams = lean > 0 && deckDepth > 0 && footDrops.length > 0 ? deckFarFor(pitch, (sc * laptopZoom) / zoom, shift) : 2;
            laptop.style.transform = `translate3d(0, ${(lowered + drag + press + centre).toFixed(2)}px, 0) perspective(var(--cam)) rotateX(${approach.toFixed(2)}deg) scale(${(sc * laptopZoom).toFixed(4)})`;
            deckCamera?.style.setProperty("--deck-far", deckCams.toFixed(3));
            deckCamera?.style.setProperty("--deck-pitch", `${deckPitch.toFixed(2)}deg`);
            // The deck recedes toward the desk's vanishing point, as seen from the landed
            // hinge. It travels with the laptop (rather than staying on the desk), so the
            // deck is never seen from below.
            deckCamera?.style.setProperty("--vp", `${deckOrigin(pitch, deckPitch, (sc * laptopZoom) / zoom, shift, deckCams).toFixed(1)}px`);
            const desk = deskRef.current;
            if (desk) {
                // Leaning in, the desk grows about where the laptop rests on it, so the two stay together.
                desk.style.transformOrigin = `50% ${(deskAnchor + shift).toFixed(1)}px`;
                desk.style.transform = `translate3d(0, ${(drag + centre - shift).toFixed(2)}px, 0)${zoom !== 1 ? ` scale(${zoom.toFixed(4)})` : ""}`;
            }

            // The window is farther away, so it trails the lowering a little.
            if (windowRef.current) {
                windowRef.current.style.transform = `translate3d(0, ${(lowered * WINDOW_LAG + drag + centre).toFixed(2)}px, 0)`;
            }
            // The camera pitches down toward the desk as the laptop is set down
            // (the desk and the mat; the keyboard deck has it as --deck-pitch).
            setPitch(`${pitch.toFixed(2)}deg`);

            // Shadows, lying on the mat in the laptop's footprint: a soft one that
            // sharpens and darkens as the laptop comes down, then a tight contact
            // shadow in the last stretch.
            // The felt sinks under the laptop as it presses in (never rising above rest).
            const sink = `${(Math.max(press, 0) * MAT_SINK).toFixed(2)}px`;
            pitched.forEach((el) => el.style.setProperty("--mat-sink", sink));

            // The dust puffs once as the laptop touches down while scrolling down.
            if (land > 0) {
                if (unclamped < PUFF_REARM) puffArmed = true;
                if (puffArmed && lastProgress < touchDown && unclamped >= touchDown) {
                    puffArmed = false;
                    if (!fast) puffDust(laptop, sc * laptopZoom);
                }
                lastProgress = unclamped;
                // The laptop show plays (or resumes) once the laptop is on the mat and
                // the scroll has slowed. As soon as the laptop lifts off again it
                // pauses, keeping its state, and Void hops home.
                if (unclamped >= touchDown) {
                    // Each fast step starts the wait again.
                    if (!showing && (fast || !showTimer)) {
                        cancelShow();
                        showTimer = window.setTimeout(() => {
                            showTimer = 0;
                            showing = true;
                            laptopShow.land();
                        }, SHOW_SETTLE);
                    }
                } else if (unclamped < touchDown - LIFT_GAP) {
                    cancelShow();
                    showing = false;
                    laptopShow.lift();
                }
            }

            const cast = castShadowRef.current;
            if (cast) {
                // High up it is a faint, wide blur; it gathers and darkens as the laptop
                // nears the mat, ending as the tight shadow it rests on.
                cast.style.opacity = (Math.min(progress / 0.6, 1) * (0.04 + 0.6 * eased ** 3)).toFixed(3);
                // Cross-faded from a very soft copy to a tighter one: changing a blur
                // itself would redraw the shadow every frame.
                const [soft, tight] = cast.children as HTMLCollectionOf<HTMLElement>;
                soft.style.opacity = (1 - eased).toFixed(3);
                tight.style.opacity = eased.toFixed(3);
                // The window light comes from behind the desk, so the higher the laptop,
                // the further toward you the shadow falls, the bigger and rounder it
                // spreads; it slides back under the laptop as it lands. At rest it is a soft
                // contact shadow, a little larger than the base and longest on the
                // viewer's side, never a solid block.
                const lift = 1 - eased;
                cast.style.transform = `translateY(${((SHADOW_REST_THROW + lift * SHADOW_THROW) * laptopWidth).toFixed(1)}px) scale(${(1.04 + 0.2 * lift).toFixed(3)}, ${(1.08 + 0.36 * lift).toFixed(3)})`;
            }
            const contact = laptopShadowRef.current;
            if (contact) {
                // Smoothstep over the last 30%, so it fades in without a visible kick.
                const near = Math.min(Math.max((progress - 0.7) / 0.3, 0), 1);
                contact.style.opacity = (near * near * (3 - 2 * near)).toFixed(3);
                // Pressed into the felt, the contact shadow spreads a little.
                contact.style.transform = dip > 0 ? `scale(${(1 + 0.035 * dip).toFixed(4)}, ${(1 + 0.08 * dip).toFixed(4)})` : "";
            }
        };

        const handleScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(apply);
        };
        const handleResize = () => {
            readLand();
            handleScroll();
        };
        // On phones the address bar shows and hides as you scroll, resizing the
        // window's height only. Re-measuring then would shift the page mid-scroll.
        const touch = window.matchMedia("(pointer: coarse)").matches;
        let { innerWidth: lastWidth, innerHeight: lastHeight } = window;
        const handleWindowResize = () => {
            const toolbar = touch && window.innerWidth === lastWidth && Math.abs(window.innerHeight - lastHeight) < lastHeight * 0.25;
            if (toolbar) return handleScroll();
            lastWidth = window.innerWidth;
            lastHeight = window.innerHeight;
            handleResize();
        };

        // Re-measure when the hero's layout settles (fonts, images) or changes size.
        const observer = new ResizeObserver(handleResize);
        if (sectionRef.current) observer.observe(sectionRef.current);

        // The laptop show only runs while enough of the laptop is on screen to
        // watch (it pauses off-screen). Without a landing, being in view is landing.
        const showObserver = new IntersectionObserver(
            ([entry]) => {
                if (!entry) return;
                const watchable = entry.intersectionRatio >= SHOW_VISIBLE;
                laptopShow.setVisible(watchable);
                if (land <= 0 && !reduceMotion && watchable) laptopShow.land();
            },
            { threshold: [0, SHOW_VISIBLE] },
        );
        if (laptopParallaxRef.current) showObserver.observe(laptopParallaxRef.current);

        readLand();
        apply();
        // The laptop's entrance waits for this (globals.css): everything that
        // shapes it has been measured once the fonts are in.
        let ready = 0;
        void document.fonts.ready.then(() => {
            ready = window.requestAnimationFrame(() => sectionRef.current?.setAttribute("data-ready", ""));
        });
        // A link to a section below ("/#faq") was aimed before the hero took its
        // final height: aim again, unless the visitor has already moved.
        const anchor = document.getElementById(window.location.hash.slice(1));
        const reaim =
            anchor && !sectionRef.current?.contains(anchor)
                ? window.requestAnimationFrame(() => jumpTo(anchor))
                : 0;
        // Lenis moves the page inside its own animation frame: update in that same
        // frame so the laptop, desk and window never trail the page by a frame.
        // (apply skips repeat positions, so the native listener below is a no-op then.)
        const unsubscribe = onSmoothScroll(apply);
        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleWindowResize);
        return () => {
            unsubscribe();
            observer.disconnect();
            showObserver.disconnect();
            cancelShow();
            window.cancelAnimationFrame(ready);
            if (reaim) window.cancelAnimationFrame(reaim);
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleWindowResize);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    const handleCTAClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        // Mobile visitors can't install a desktop app: share the link to their computer instead.
        if (platformInfo.isMobileShare) {
            e.preventDefault();
            void sendToDesktop();
        }
    };

    // The gap under the desk follows the one between every pair of sections: the hero's bottom padding (--sp, the
    // same as SECTION_SPACING in section.tsx) plus the next section's top padding. The desk's legs hang about
    // --desk-overhang (measured: 64-104px from 500 to 1400px wide; 5vw + 50px fits within ~15px) below where the
    // hero's content ends, so that is added on top, keeping the visible gap equal to a section's at every width.
    // (--desk-lift, set in the measuring, takes off how far the desk has moved up by the end of the camera's lean;
    // --desk-trim is the rest, fitted: measured 49-58px too much from 390 to 900px wide, and within 15px from 1024 up.)
    return (
        <section ref={sectionRef} id="hero" className="@container [--hero-done:var(--hero-done-sky)] relative w-full [--sp:4rem] md:[--sp:6rem] lg:[--sp:7rem] [--desk-overhang:calc(5vw_+_50px)] [--desk-trim:54px] lg:[--desk-trim:0px] pb-[calc(var(--sp)_+_var(--desk-overhang)_-_var(--desk-lift,0px)_-_var(--desk-trim))] flex flex-col items-center bg-white overflow-x-clip [--wm:clamp(16px,calc(9cqw_-_24px),220px)] [--ww:min(1120px,calc(100cqw_-_2*var(--wm)))] [--wt:clamp(10px,1.6cqw,24px)] [--so:clamp(8px,2cqw,32px)] [--lw:calc(var(--ww)*0.8)] lg:[--lw:min(900px,calc(var(--ww)_-_2*clamp(130px,14cqw,200px)))] [--ov:0.22] sm:[--ov:0.17] lg:[--ov:0.29] lg:short:[--ov:0.18] [--sill:22px] sm:[--sill:28px] lg:[--sill:36px] xl:[--sill:42px] [--wb:calc(var(--lw)*0.28_-_var(--lw)*var(--ov))] lg:[--wb:calc(var(--wt)/2)] [--land:0px] animated:sm:[--land:140px] animated:lg:[--land:220px] animated:xl:[--land:260px] animated:lg:short:[--land:180px] [--land-min:0.75] sm:[--land-min:0.45] [--cam:calc(var(--lw)*2.4)] [--pitch-from:76] [--pitch-to:68] [--pitch:68deg] [--pitch-end:77]">
            {/*
              The window hangs on the white wall (the page): a walnut French casement with
              wall space either side, a sill that sticks out past it, and the laptop in
              front, overlapping the window's bottom edge at every size.
              From sm the copy sits inside the glass (both in one grid cell). On phones
              the copy moves out onto the wall above, and the window (panels nearly
              closed) becomes the picture under it, so the text gets full contrast and width.
              There the copy takes 60% of the screen below the header, 50% on tall
              phones (taller than 2:1), or its natural height if that is more, and the window fills the rest above the peeking laptop.
            */}
            {/* The track the stage is held along: the stage, then the room to scroll while it is held */}
            <div className="w-full flex flex-col">
            <div ref={stageRef} data-hero-stage className="relative animated:sticky w-full flex flex-col items-center">
            <div ref={windowRef} className="relative w-[var(--ww)] mt-[var(--wt)] flex flex-col items-center">
                    <div className="relative w-full grid grid-cols-1 grid-rows-[minmax(auto,calc((100svh_-_64px)*0.6_-_var(--wt)))_minmax(120px,1fr)] [@media(max-aspect-ratio:1/2)]:grid-rows-[minmax(auto,calc((100svh_-_64px)*0.5_-_var(--wt)))_minmax(120px,1fr)] min-h-[calc(100svh_-_64px_-_var(--wt)_-_var(--sill)_-_var(--wb))] sm:grid-rows-1 sm:min-h-0">
                        {/*
                          The window: softened corners and layered shadows (a tight contact
                          shadow, a mid one, and a long soft one falling down the wall), so
                          it sits on the wall instead of looking pasted on.
                        */}
                        <div ref={glassRef} className="[--town-cut:26.4px] sm:[--town-cut:35.2px] lg:[--town-cut:44px] [--town-lift:max(0px,calc(var(--lw)*var(--ov)_-_var(--sill)_-_var(--town-cut)))] relative col-start-1 row-start-2 sm:row-start-1 overflow-hidden rounded-[6px] sm:rounded-[9px] lg:rounded-[12px] shadow-[0_1px_2px_rgb(40_20_10/0.14),0_6px_12px_-6px_rgb(40_20_10/0.22),0_28px_48px_-24px_rgb(40_20_10/0.42)]">
                            {/* The town is raised so its rooftops show above the laptop's lid: the lid's
                                overlap of the glass, less 40% of the skyline (--town-cut, 22 units).
                                All CSS, so it is right from the first frame and never jumps. */}
                            <WindowSky lift="var(--town-lift)" />
                            <WindowFrame />
                        </div>

            {/* Centered Hero Copy & Actions */}
            <div className={`relative z-30 col-start-1 row-start-1 w-full flex flex-col items-center justify-center gap-7 sm:gap-6 sm:px-12 md:px-14 pt-12 pb-12 sm:pt-24 lg:short:pt-20 sm:pb-[calc(var(--lw)*var(--ov)_+_24px)] sm:min-h-[calc(100svh_-_64px_-_var(--wt)_-_var(--sill)_-_var(--wb))]`}>
                <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute -z-10 left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[min(1000px,135%)] h-[78%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_255_255/0.62),rgb(255_255_255/0.32)_55%,transparent)] blur-2xl transition-opacity duration-1000 opacity-85 in-data-[sky=night]:opacity-100 in-data-[sky=dawn]:opacity-100"
                />
                <div className="w-full flex justify-center items-center">
                    <h1 className="font-pixel text-[clamp(1.8rem,calc(10.7vw_-_5px),2.9rem)] sm:text-display-xl font-semibold text-ink text-center leading-[1.02]">
                        <span className="block whitespace-nowrap animate-hero-headline-1">
                            The Coziest Way
                        </span>
                        <span className="block whitespace-nowrap animate-hero-headline-2">
                            to Get Things{" "}
                            <DoneWord />
                        </span>
                    </h1>
                </div>

                {/* Subtitle */}
                <div className="w-full flex justify-center items-center px-4 animate-hero-fade-up-2">
                    <p className="max-w-[620px] sm:max-w-[min(620px,calc(var(--ww)*0.64))] text-balance text-base md:text-lg text-muted sm:font-medium sm:text-[#33404D] text-center tracking-[0.01em] leading-relaxed transition-colors duration-1000 sm:in-data-[sky=night]:text-ink sm:in-data-[sky=dawn]:text-ink">
                        A calm Pomodoro timer for your desktop, with a cat who focuses
                        alongside you. Free to download.
                    </p>
                </div>

                {/* Download Options */}
                <div id="hero-cta" className="sm:relative scroll-mt-24 w-full -mx-6 md:-mx-10 pt-2 flex flex-col justify-center items-center gap-4 animate-hero-fade-up-3">
                    {/* CTA row: Download button */}
                    <div className="relative w-full max-w-chrome flex items-center justify-center">
                        <div className="relative inline-flex items-center justify-center">
                            {/* Plain <a>, not next/link: Link prefetches its href as a page, but installers are files */}
                            <a
                                suppressHydrationWarning
                                href={platformInfo.href}
                                download={platformInfo.fileName}
                                onClick={handleCTAClick}
                                data-os={detectedPlatform}
                                className={buttonClasses({
                                    success: copied,
                                    className: "group min-[360px]:px-7 animate-cta-aura",
                                })}
                            >
                                {copied ? (
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                ) : platformInfo.iconType === "share" ? (
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                        className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                    >
                                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                                        <polyline points="16 6 12 2 8 6" />
                                        <line x1="12" y1="2" x2="12" y2="15" />
                                    </svg>
                                ) : (
                                    // Inline so the icon follows the label color (currentColor)
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                       
                                    >
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <path d="M7 10l5 5 5-5" />
                                        <path d="M12 15V3" />
                                    </svg>
                                )}
                                <span className={buttonLabelClasses("lg")}>
                                    {copied ? (
                                        <>
                                            Link Copied!
                                            <PixelArt rows={PAW} palette={{ p: "currentColor" }} className="inline-block ml-1.5 w-[1.1em] h-auto align-[-0.15em]" smooth />
                                        </>
                                    ) : (
                                        platformInfo.label
                                    )}
                                </span>
                            </a>
                        </div>

                    </div>

                    {/* Secondary meta row: other platforms (desktop) or platform note (mobile) */}
                    <div
                        suppressHydrationWarning
                        className="relative flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs md:text-sm text-muted sm:text-[#33404D] tracking-[0.02em] animate-hero-fade-up-3b transition-colors duration-1000 sm:in-data-[sky=night]:text-ink sm:in-data-[sky=dawn]:text-ink"
                    >
                        {isMobile ? (
                            <span>{platformInfo.altPlatformText}</span>
                        ) : (
                            <div className="relative flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                            {platformInfo.buildLabel && (
                                <>
                                    <span>{platformInfo.buildLabel}</span>
                                    <span aria-hidden="true">·</span>
                                </>
                            )}
                            <div className="inline-flex items-center">
                                {/* Other Platforms Popover Trigger */}
                                <button
                                    ref={platformsTriggerRef}
                                    type="button"
                                    popoverTarget="other-platforms-list"
                                    aria-expanded={platformsOpen}
                                    aria-controls="other-platforms-list"
                                    className={`inline-flex items-center gap-1 rounded hover:text-black transition-colors duration-200 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                                        platformsOpen
                                            ? "text-black [-webkit-text-stroke:0.35px_currentColor]"
                                            : ""
                                    }`}
                                >
                                    <span className="transition-colors duration-200 group-hover:[-webkit-text-stroke:0.35px_currentColor]">
                                        {platformInfo.altPlatformText || "Other platforms"}
                                    </span>
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                        className={`w-4 h-4 transition-all duration-200 group-hover:text-black group-hover:[stroke-width:1.5px] ${
                                            platformsOpen
                                                ? "rotate-180 text-black [stroke-width:1.5px]"
                                                : ""
                                        }`}
                                    >
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </button>

                                {/*
                                  Floating Other Platforms list (disclosure pattern: plain links, Tab to move).
                                  A native popover in the top layer, placed under the trigger by the effect above.
                                */}
                                <div
                                    ref={platformsListRef}
                                    id="other-platforms-list"
                                    popover="auto"
                                    className="fixed inset-auto m-0 overflow-visible w-[min(340px,calc(100vw_-_32px))] rounded-card bg-white border-2 border-stroke p-1.5 shadow-elevated text-xs md:text-sm text-muted tracking-[0.02em] origin-top opacity-0 -translate-y-1.5 scale-95 open:opacity-100 open:translate-y-0 open:scale-100 starting:open:opacity-0 starting:open:-translate-y-1.5 starting:open:scale-95 transition-[opacity,translate,scale,display,overlay] transition-discrete duration-200 ease-out motion-reduce:transition-none"
                                >
                                    <div className="flex flex-col gap-0.5">
                                        {otherDownloads(platformInfo.downloadId ?? "windows").map((item) => (
                                            <a
                                                key={item.id}
                                                href={item.href}
                                                download={item.fileName}
                                                onClick={() => platformsListRef.current?.hidePopover()}
                                                className="group/item flex items-center justify-between gap-3 px-3 py-2.5 rounded-control hover:bg-sky-50 active:bg-sky-100 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                            >
                                                <div className="flex items-center gap-3">
                                                    {/* Platform Icon Badge */}
                                                    <div className="w-8 h-8 rounded-chip bg-control-track group-hover/item:bg-accent-strong text-ink group-hover/item:text-white flex items-center justify-center shrink-0 transition-colors">
                                                        <OsIcon os={item.os} />
                                                    </div>

                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-semibold text-ink-strong group-hover/item:text-black">
                                                            {item.name}
                                                        </span>
                                                        <span className="text-micro leading-snug text-muted">
                                                            {item.subtitle}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* File Format & Download Action */}
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted group-hover/item:text-ink shrink-0 transition-colors">
                                                    {item.extension}
                                                    <svg
                                                        width="13"
                                                        height="13"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="1.75"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        aria-hidden="true"
                                                    >
                                                        <path d="M12 5v14M19 12l-7 7-7-7" />
                                                    </svg>
                                                </span>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

                    </div>

                {/*
                  The sill, with just the plant on it. No cats on the hero sill (user
                  decision, Dec 1): don't add SpriteCat or SillShadow back here. The
                  download banner's sill keeps its cats.
                */}
                <WindowSill className="z-30">
                    <SillPlant className="hidden xl:block absolute bottom-[calc(100%-14px)] right-[4%] w-[88px] h-auto" />
                </WindowSill>
                {/*
                  Light from the window spilling onto the wall below the sill, tinted by
                  the time of day (--wall-light): brightest under the window and fading
                  softly in every direction, so the window and the desk read as one room.
                  It falls away from the sun or moon (--body-t): left of centre while the
                  sun is on the right in the morning, sliding right as it crosses the sky.
                */}
                <div aria-hidden="true" className="absolute -inset-x-[12%] top-full h-[calc(var(--land)_+_var(--lw)*0.7)] -z-10 pointer-events-none bg-[radial-gradient(ellipse_50%_100%_at_calc(35%_+_30%_*_var(--body-t,0.5))_0%,rgb(var(--wall-light)/var(--wall-a))_0%,rgb(var(--wall-light)/calc(var(--wall-a)*0.55))_35%,rgb(var(--wall-light)/calc(var(--wall-a)*0.18))_62%,transparent_85%)]" />
            </div>

            {/*
              The visitor's laptop, in the foreground, overlapping the bottom of the window
              and the sill at every size, as seen from the chair.
            */}
            <div
                ref={laptopParallaxRef}
                className="relative z-40 w-[var(--lw)] mt-[calc(var(--lw)*var(--ov)*-1)] origin-bottom will-change-transform"
            >
                <div className="relative animate-hero-laptop">
                    <div className="relative z-10">
                        <Laptop>
                            <LaptopDesktop />
                        </Laptop>
                    </div>
                </div>
                {/* Pawse popping out around the laptop once it lands */}
                <LaptopPopouts />
                {/* The desk's own things (notepad, pen, sticky notes, pomodoro timer), on the mat beside the laptop */}
                <DeskItems />
                {/* Pixel dust puffed from under the deck as it lands (placed by puffDust; sizes in % of the laptop's width) */}
                <div ref={dustRef} aria-hidden="true" className="desk-dust absolute z-20 pointer-events-none text-[calc(var(--lw)/100)]">
                    {DUST.map((g, i) => (
                        <span
                            key={i}
                            style={
                                {
                                    left: `${g.x}%`,
                                    bottom: `${g.y}%`,
                                    background: DUST_COLORS[g.c],
                                    "--s": `${g.s}em`,
                                    "--dx": `${g.dx}em`,
                                    "--dy": `${g.dy}em`,
                                    "--d": `${g.d}ms`,
                                } as React.CSSProperties
                            }
                        />
                    ))}
                </div>
            </div>

            {/*
              The desk, in the window's art style: the same wood-h grain and lighting
              (warm light from the window, the sill's shadow along the back), a front
              edge with highlight and dark underside like the sill, and an apron with a
              drawer that fades into the page. Lighter oak than the sill so the two
              read as different furniture. The felt mat and mug rest on it, placed so
              the laptop's base meets the mat once it has been lowered by --land.
              --pitch is the camera angle, driven by the landing.
            */}
            <div
                ref={deskRef}
                aria-hidden="true"
                style={
                    {
                        "--mat-back": `calc(var(--lw) * ${MAT_BACK})`,
                        "--mat-back-seen": `calc(var(--lw) * ${MAT_BACK_SEEN})`,
                    } as React.CSSProperties
                }
                className="relative z-0 shrink-0 w-[calc(var(--lw)*1.72)] lg:w-[min(calc(var(--ww)*1.1),calc(100%_-_8px))] h-[calc(var(--lw)*0.2)] mt-[calc(var(--land)_+_var(--lw)*0.02_+_var(--mat-back-seen))] mb-[calc(var(--lw)*0.1_-_var(--land))] pointer-events-none select-none [perspective:var(--cam)] [--lp-w:calc(var(--lw)*1.55)] [--lp-h:calc(var(--lw)*1.2)] [--lp-top:calc(var(--lw)*0.1)] [--lp-x:calc((var(--body-t,0.5)_-_0.5)_*_var(--lw)_*_0.5)] [--lp-skew:calc((var(--body-t,0.5)_-_0.5)_*_40deg)]"
            >
                <DeskLightFilters />
                {/* Desk top */}
                <div data-pitch data-desk-top className="wood-h [--wood:#BE936B] absolute inset-x-0 bottom-0 h-[calc(var(--lw)*1.5)] origin-bottom [transform:rotateX(var(--pitch))] [transform-style:preserve-3d] rounded-t-[6px] shadow-[inset_0_2px_0_rgb(255_236_210/0.3)]">
                    <div className="absolute inset-0 rounded-t-[6px] bg-[linear-gradient(180deg,rgb(40_20_10/0.22)_0%,transparent_12%,rgb(255_236_210/0.2)_42%,transparent_78%,rgb(30_14_4/0.08)_100%)]" />
                    {/* Soft light bounced around the room, toward the back of the desk */}
                    <div className="absolute inset-0 rounded-t-[6px] bg-[radial-gradient(ellipse_60%_45%_at_50%_8%,rgb(var(--wall-light)/calc(var(--wall-a)*0.5)),rgb(var(--wall-light)/calc(var(--wall-a)*0.15))_55%,transparent_100%)]" />
                    {/* The window's patch of light, in the desk's perspective (kept on the desk) */}
                    <div className="absolute inset-0 overflow-hidden rounded-t-[6px]">
                        <WindowLight top="var(--lp-top)" surface="wood" />
                    </div>
                </div>
                {/* Front edge: highlight on top, dark underside, like the sill */}
                <div ref={deskEdgeRef} className="wood-h [--wood:#9A6B45] absolute inset-x-0 top-full h-[clamp(10px,1.7cqw,24px)] rounded-b-[6px] shadow-[inset_0_1px_0_rgb(255_226_196/0.45),inset_0_-1px_0_rgb(30_14_4/0.5),0_2px_3px_rgb(40_20_10/0.25)]" />
                <TableBase />

                {/* The felt mat and what sits on it, centred on the desk */}
                <div className="absolute left-1/2 -translate-x-1/2 bottom-[calc(var(--lw)*0.025)] w-[min(calc(var(--lw)*1.42),86%)] h-full [perspective:var(--cam)]">
                {/*
                  One thick mat: its side wall is its own outline stepped down to
                  --thick (in the mat's plane, scaled by the camera angle so it always shows the thickness it has at the end of the lean, PITCH_END),
                  lighter at the top and darker toward the desk, under a lit rim.
                  One element, so the sides and rounded corners always join.
                */}
                <div data-desk-mat data-pitch className="felt absolute inset-x-0 bottom-0 h-[calc(var(--lw)*0.82)] [--thick:calc(clamp(5px,0.85cqw,11px)*cos(77deg)/cos(var(--pitch,77deg)))] [--foot:calc(var(--lw)*0.2)] origin-bottom [transform:translateY(var(--mat-sink,0px))_rotateX(var(--pitch))_translateY(calc(var(--mat-back)*-1))] [transform-style:preserve-3d] rounded-[clamp(14px,3cqw,32px)] shadow-[inset_0_3px_0_rgb(255_255_255/0.7),inset_0_-5px_2px_-1px_rgb(255_255_255/0.95),0_calc(var(--thick)*0.125)_0_#C9D8E5,0_calc(var(--thick)*0.25)_0_#C0D0DF,0_calc(var(--thick)*0.375)_0_#B7C8D8,0_calc(var(--thick)*0.5)_0_#ADC0D1,0_calc(var(--thick)*0.625)_0_#A3B7C9,0_calc(var(--thick)*0.75)_0_#99AEC1,0_calc(var(--thick)*0.875)_0_#90A5B9,0_calc(var(--thick)*1)_0_#869BB0,0_calc(var(--thick)_+_3px)_0_#6F849A,0_calc(var(--thick)_+_10px)_18px_-2px_rgb(40_20_10/0.42)]">
                    {/* (preserve-3d: the cats sitting on the mat, laptop-popouts, stand up in its 3D space) */}
                    {/* The same patch of light where it falls across the mat (the mat's back edge is 0.655 × --lw, less --mat-back, in front of the desk top's) */}
                    <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                        <WindowLight top="calc(var(--lp-top) - var(--lw) * 0.655 + var(--mat-back))" surface="felt" />
                    </div>
                    <div className="absolute inset-[clamp(6px,1.2cqw,16px)] rounded-[clamp(10px,2.2cqw,22px)] border-2 border-dashed border-[rgb(70_105_140/0.28)]" />
                    {/*
                      Shadows in the laptop's footprint, lying on the mat (so they share its
                      perspective): a soft one that sharpens as the laptop comes down, and a
                      soft contact shadow revealed as it lands. Both fade by gradient, not
                      only blur: on the tilted mat a blur is squashed front-to-back and reads hard.
                    */}
                    <div
                        ref={castShadowRef}
                        className="absolute left-1/2 -ml-[calc(var(--lw)*0.5*var(--shadow-scale,1))] w-[calc(var(--lw)*var(--shadow-scale,1))] bottom-[var(--foot)] h-[var(--deck-depth,calc(var(--lw)*0.6))] opacity-0 motion-reduce:opacity-60"
                    >
                        {/* Held high (very soft), then resting (tighter): see apply() */}
                        <div className={`${CAST_SHADOW} blur-[32px] opacity-0`} />
                        <div className={`${CAST_SHADOW} blur-[8px]`} />
                    </div>
                    <div
                        ref={laptopShadowRef}
                        className="absolute left-1/2 -ml-[calc(var(--lw)*0.5*var(--shadow-scale,1))] w-[calc(var(--lw)*var(--shadow-scale,1))] bottom-[calc(var(--foot)_-_var(--lw)*0.03)] h-[var(--deck-depth,calc(var(--lw)*0.6))] bg-[linear-gradient(to_top,transparent,rgb(40_20_10/0.3)_9%,rgb(40_20_10/0.3))] [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] blur-[1px] opacity-0 max-sm:opacity-100 motion-reduce:opacity-100"
                    />
                </div>
                </div>
            </div>
            </div>
            {/* The scroll the stage is held for (see readLand; the fallback is close to it for the first paint) */}
            <div
                aria-hidden="true"
                className="h-0 animated:h-[var(--travel,calc(max(var(--land),var(--lw)*var(--land-min))*2.4_+_20svh))]"
            />
            </div>
        </section>
    );
}
