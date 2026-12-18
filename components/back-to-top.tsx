"use client";

import { useEffect, useState } from "react";
import { glideToTop } from "@/lib/smooth-scroll";

/** A way back up, once well down a long page. */
export default function BackToTop() {
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const update = () => {
            // On the homepage, not before How It Works: the hero scroll show is on screen until then.
            const next = document.getElementById("how-it-works");
            const pastHero = next ? next.getBoundingClientRect().top < 0 : true;
            setShown(pastHero && window.scrollY > window.innerHeight * 2);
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

    return (
        <button
            type="button"
            onClick={() => {
                glideToTop();
                document.getElementById("main-content")?.focus({ preventScroll: true });
            }}
            aria-label="Back to Top"
            className="fixed bottom-4 right-4 z-[46] flex items-center justify-center w-11 h-11 rounded-pill border-2 border-stroke bg-white text-ink shadow-elevated cursor-pointer hover:border-stroke-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
        >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
        </button>
    );
}
