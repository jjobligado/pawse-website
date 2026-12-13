"use client";

import { useSyncExternalStore } from "react";
import { flush, track } from "@/lib/analytics/track";
import { chooseMotion, isLite } from "@/lib/motion";

function subscribe(onChange: () => void) {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lite"] });
    return () => observer.disconnect();
}

/**
 * The visitor's own switch for the page's animations (lib/motion), in the header
 * and the phone menu. Not shown when the system already asks for reduced motion.
 * The knob follows <html data-lite> through CSS, so it is right from first paint.
 */
export default function MotionSwitch({ className = "", labelClassName = "" }: { className?: string; labelClassName?: string }) {
    const lite = useSyncExternalStore(subscribe, isLite, () => false);

    return (
        <button
            type="button"
            role="switch"
            aria-checked={lite}
            onClick={() => {
                const to = lite ? "full" : "lite";
                track("motion_toggle", { to });
                flush(); // the choice reloads the page
                chooseMotion(to);
            }}
            className={`flex items-center gap-2 whitespace-nowrap cursor-pointer motion-reduce:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${className}`}
        >
            <span className={labelClassName}>Reduce Motion</span>
            <span aria-hidden="true" className="relative block h-4 w-7 shrink-0 rounded-full bg-stroke-strong [html[data-lite]_&]:bg-accent-strong">
                <span className="absolute left-0.5 top-0.5 size-3 rounded-full bg-white shadow-sm [html[data-lite]_&]:translate-x-3" />
            </span>
        </button>
    );
}
