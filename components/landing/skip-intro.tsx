"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { jumpTo } from "@/lib/smooth-scroll";
import { track } from "@/lib/analytics/track";

/**
 * "Skip Intro": offered while the hero's scroll show is on screen, jumping
 * straight to How It Works. Not shown at the very top (nothing to skip yet) or
 * when the page is still (no show).
 */
export default function SkipIntro() {
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const update = () => {
            const next = document.getElementById("how-it-works");
            setShown(
                !!next &&
                    document.documentElement.dataset.motion === "full" &&
                    window.scrollY > 40 &&
                    next.getBoundingClientRect().top > window.innerHeight * 0.6,
            );
        };
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, []);

    if (!shown) return null;

    // In <body>, so it is fixed to the screen whatever the page around it does.
    return createPortal(
        <button
            type="button"
            onClick={() => {
                const next = document.getElementById("how-it-works");
                if (!next) return;
                track("skip_intro");
                jumpTo(next);
                // Keyboard and screen reader users continue from there too.
                next.setAttribute("tabindex", "-1");
                next.focus({ preventScroll: true });
            }}
            className="fixed bottom-4 right-4 z-[46] rounded-pill border-2 border-stroke bg-white px-4 py-2 text-sm font-medium text-ink shadow-elevated cursor-pointer hover:border-stroke-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
            Skip Intro
        </button>,
        document.body,
    );
}
