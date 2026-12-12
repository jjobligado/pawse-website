"use client";

import { flush, track } from "@/lib/analytics/track";
import { useSyncExternalStore } from "react";
import { chooseMotion, isLite } from "@/lib/motion";

function subscribe(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lite"] });
    return () => observer.disconnect();
}

/** "off": the system already asks for reduced motion, so there is nothing to choose. */
const getState = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : isLite() ? "lite" : "full";

/** The visitor's own switch for the page's animations (lib/motion). */
export default function FooterMotionToggle() {
    const state = useSyncExternalStore(subscribe, getState, () => "off" as const);
    if (state === "off") return null;

    return (
        <button
            type="button"
            onClick={() => {
                const to = state === "lite" ? "full" : "lite";
                track("motion_toggle", { to });
                flush(); // the choice reloads the page
                chooseMotion(to);
            }}
            className="-my-2 px-2 py-3 text-caption text-ink-soft underline underline-offset-2 rounded cursor-pointer hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
            {state === "lite" ? "Turn Animations On" : "Reduce Animations"}
        </button>
    );
}
