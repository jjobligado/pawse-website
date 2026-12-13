"use client";

import { useState, useSyncExternalStore } from "react";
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
 * Flipping it slides the knob, fades the page out, then reloads (lib/keep-place
 * fades it back in at the same spot).
 */
export default function MotionSwitch({ className = "", labelClassName = "" }: { className?: string; labelClassName?: string }) {
    const lite = useSyncExternalStore(subscribe, isLite, () => false);
    // Set while the page fades out: where the knob is heading.
    const [going, setGoing] = useState<boolean | null>(null);
    const trackColour = going === null ? "bg-stroke-strong [html[data-lite]_&]:bg-accent-strong" : going ? "bg-accent-strong" : "bg-stroke-strong";
    const knob = going === null ? "[html[data-lite]_&]:translate-x-3" : going ? "translate-x-3" : "translate-x-0";

    return (
        <button
            type="button"
            role="switch"
            aria-checked={going ?? lite}
            onClick={() => {
                if (going !== null) return;
                const to = lite ? "full" : "lite";
                track("motion_toggle", { to });
                flush(); // the choice reloads the page
                setGoing(!lite);
                document.documentElement.setAttribute("data-place", "leave");
                window.setTimeout(() => {
                    if (chooseMotion(to)) return;
                    // Storage is blocked: nothing changes, so put things back.
                    document.documentElement.removeAttribute("data-place");
                    setGoing(null);
                }, 240);
            }}
            className={`flex items-center gap-2 whitespace-nowrap cursor-pointer motion-reduce:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${className}`}
        >
            <span className={labelClassName}>Reduce Motion</span>
            <span aria-hidden="true" className={`relative block h-4 w-7 shrink-0 rounded-full transition-colors duration-200 ${trackColour}`}>
                <span className={`absolute left-0.5 top-0.5 size-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${knob}`} />
            </span>
        </button>
    );
}
