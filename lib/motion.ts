/**
 * How much the page moves. The full show is an enhancement: the page's own CSS
 * lays out a still, complete hero, and <html data-motion="full"> adds the room
 * the landing needs and holds the scene while it plays.
 *
 * The head script decides before the first paint, so the page is the right
 * height from the start:
 * - reduced motion: still (handled by the CSS and components themselves);
 * - lite (<html data-lite>): still, with ambient animation paused, native
 *   scrolling and no parallax. For devices likely to struggle (data saver, 2G,
 *   4 GB of memory or less, 4 processor cores or fewer), for those where
 *   scrolling was measured to be slow, or because the visitor asked;
 * - otherwise full. It is taken back if the app's JavaScript has not arrived
 *   within MOTION_TIMEOUT: a broken connection then shows the still page, not
 *   an empty gap.
 */
const MOTION_TIMEOUT = 8000;
const READY = "__pawseMotionReady";
const WANTED = "__pawseMotionWanted";
/** The visitor's own choice: "full" or "lite". */
const CHOICE_KEY = "pawse-motion";
/** When scrolling was last measured to be slow, and how long that is believed. */
const SLOW_KEY = "pawse-slow";
const SLOW_FOR = 7 * 24 * 60 * 60 * 1000;

export const MOTION_SCRIPT = `(function(){try{var w=window,r=document.documentElement;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var c=null,s=0;try{c=localStorage.getItem("${CHOICE_KEY}");s=+localStorage.getItem("${SLOW_KEY}")}catch(e){}var n=navigator,k=n.connection||{};var weak=k.saveData||/2g/.test(k.effectiveType||"")||n.deviceMemory<=4||n.hardwareConcurrency<=4||Date.now()-s<${SLOW_FOR};if(c==="lite"||(c!=="full"&&weak)){r.setAttribute("data-lite","");return}w.${WANTED}=true;r.setAttribute("data-motion","full");setTimeout(function(){if(!w.${READY})r.removeAttribute("data-motion")},${MOTION_TIMEOUT})}catch(e){}})()`;

type Flags = Window & { [READY]?: boolean; [WANTED]?: boolean };

/** Called by the hero once it can drive the show. Returns whether it should. */
export function motionReady(): boolean {
    const w = window as Flags;
    w[READY] = true;
    if (!w[WANTED]) return false;
    document.documentElement.setAttribute("data-motion", "full");
    return true;
}

export const isLite = () => document.documentElement.hasAttribute("data-lite");

/** Save the visitor's choice and reload, as it changes the page's layout. */
export function chooseMotion(choice: "full" | "lite"): boolean {
    try {
        localStorage.setItem(CHOICE_KEY, choice);
        localStorage.removeItem(SLOW_KEY);
    } catch {
        return false; // storage blocked: nothing to keep the choice in
    }
    window.location.reload();
    return true;
}

/** A scroll frame slower than this (ms) is a struggle: under 25 frames a second. */
const SLOW_FRAME = 40;
/** Frames of scrolling to judge by, and how long to let the page load first. */
const SAMPLE = 60;
/** Slow samples in a row it takes, so one busy moment doesn't count. */
const SLOW_IN_A_ROW = 2;
const SETTLE_AFTER_LOAD = 3000;

/**
 * Watches frame times while the visitor scrolls. If they stay slow, turns lite on:
 * what can change under their eyes changes at once (data-lite, and `onSlow`);
 * the hero's layout only from the next visit, so nothing moves around them.
 * A visitor who chose "full" is left alone. Returns a function that stops it.
 */
export function watchScrollFrames(onSlow: () => void): () => void {
    try {
        if (localStorage.getItem(CHOICE_KEY) === "full") return () => {};
    } catch {
        return () => {};
    }
    const startedAt = performance.now();
    const frames: number[] = [];
    let frame = 0;
    let last = 0;
    let scrolledAt = 0;
    let slowRuns = 0;
    const stop = () => {
        window.removeEventListener("scroll", onScroll);
        cancelAnimationFrame(frame);
        frame = 0;
    };
    const tick = (now: number) => {
        if (last && !document.hidden) frames.push(now - last);
        last = now;
        if (frames.length >= SAMPLE) {
            const slow = [...frames].sort((a, b) => a - b)[SAMPLE / 2] > SLOW_FRAME;
            frames.length = 0;
            slowRuns = slow ? slowRuns + 1 : 0;
            if (slowRuns >= SLOW_IN_A_ROW) {
                stop();
                try {
                    localStorage.setItem(SLOW_KEY, String(Date.now()));
                } catch {}
                document.documentElement.setAttribute("data-lite", "");
                onSlow();
                return;
            }
        }
        // Only while scrolling: stop shortly after the last scroll.
        if (now - scrolledAt < 150) frame = requestAnimationFrame(tick);
        else {
            frame = 0;
            last = 0;
        }
    };
    const onScroll = () => {
        scrolledAt = performance.now();
        if (!frame && scrolledAt - startedAt > SETTLE_AFTER_LOAD) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return stop;
}
