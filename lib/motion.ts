/**
 * The full scroll show is an enhancement. The page's own CSS lays out a still,
 * complete hero; <html data-motion="full"> adds the room the landing needs and
 * holds the scene while it plays. The head script sets it before the first paint
 * (so the page is the right height from the start), and takes it back if the
 * app's JavaScript has not arrived within MOTION_TIMEOUT: a slow or broken
 * connection then shows the still page, not an empty gap.
 */
const MOTION_TIMEOUT = 8000;
const READY = "__pawseMotionReady";

export const MOTION_SCRIPT = `(function(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var r=document.documentElement;r.setAttribute("data-motion","full");setTimeout(function(){if(!window.${READY})r.removeAttribute("data-motion")},${MOTION_TIMEOUT})}catch(e){}})()`;

/** Called by the hero once it can drive the show. */
export function motionReady() {
    (window as unknown as Record<string, boolean>)[READY] = true;
    document.documentElement.setAttribute("data-motion", "full");
}
