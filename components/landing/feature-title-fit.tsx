"use client";

import { useLayoutEffect } from "react";

/**
 * Where the Focus and Break headings are centred (below lg), both go on one line if BOTH fit on one; if either
 * would wrap, both keep their two lines. Marks <html data-titles-one-line> (see .ft-line in globals.css), tries it,
 * counts each heading's lines, and takes it off again if any needs more than one. Runs before paint, so the
 * trial never shows. Wide screens (left-aligned in a narrow column) always keep two lines.
 */
export default function FeatureTitleFit() {
    useLayoutEffect(() => {
        const root = document.documentElement;
        const wide = window.matchMedia("(min-width: 1024px)");

        // How many lines the heading's text takes: the distinct heights of its words' boxes (text only, not the spans)
        const lines = (el: Element) => {
            const tops = new Set<number>();
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                if (!node.textContent?.trim()) continue;
                const range = document.createRange();
                range.selectNodeContents(node);
                for (const r of range.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top));
            }
            return tops.size;
        };

        const fit = () => {
            root.removeAttribute("data-titles-one-line");
            if (wide.matches) return;
            const titles = [...document.querySelectorAll("[data-fit-title] h2")];
            if (!titles.length) return;
            root.setAttribute("data-titles-one-line", "");
            if (titles.some((t) => lines(t) > 1)) root.removeAttribute("data-titles-one-line");
        };

        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(root);
        // The pixel font arrives after first paint and changes the widths.
        void document.fonts?.ready.then(fit);
        return () => {
            observer.disconnect();
            root.removeAttribute("data-titles-one-line");
        };
    }, []);

    return null;
}
