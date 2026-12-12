"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { setLenis } from "@/lib/smooth-scroll";
import { isLite, watchScrollFrames } from "@/lib/motion";

/**
 * Inertia scrolling for the whole site: the wheel eases the page toward its
 * target instead of jumping in steps. It still scrolls the real window, so
 * scroll listeners, IntersectionObservers and `position: sticky` keep working.
 * `anchors` sends "#id" links through it (it honours `scroll-mt-*`), and it
 * switches itself off for visitors who prefer reduced motion. In lite mode (lib/motion)
 * scrolling stays native, so a busy page can't hold it up.
 */
export default function SmoothScrollProvider() {
    useEffect(() => {
        if (isLite()) return;
        const lenis = new Lenis({
            autoRaf: true,
            lerp: 0.1, // share of the remaining distance covered each frame: lower = floatier
            wheelMultiplier: 0.9,
            anchors: true,
            respectReducedMotion: true,
        });
        setLenis(lenis);
        const drop = () => {
            setLenis(null);
            lenis.destroy();
        };
        let dropped = false;
        const stopWatching = watchScrollFrames(() => {
            dropped = true;
            drop();
        });
        return () => {
            stopWatching();
            if (!dropped) drop();
        };
    }, []);

    return null;
}
