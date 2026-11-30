"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { jumpToTop } from "@/lib/smooth-scroll";

/**
 * Every page change starts at the very top. Next.js on its own scrolls the
 * page content to the top of the window, which leaves it 64px down (the height
 * of the sticky header above <main>). Links to a section ("/#faq") keep their
 * own scroll position, and the first load keeps the browser's own restore.
 */
export default function ScrollToTop() {
    const pathname = usePathname();
    // The path last scrolled for. Compared rather than a "first run" flag, so a
    // repeated effect run (React's dev double-invoke) on a refresh isn't taken for
    // a page change and doesn't undo the browser's restored scroll.
    const lastPath = useRef(pathname);

    useEffect(() => {
        if (lastPath.current === pathname) return;
        lastPath.current = pathname;
        if (window.location.hash) return;
        jumpToTop();
    }, [pathname]);

    return null;
}
