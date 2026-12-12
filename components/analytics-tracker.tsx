"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { flush, track, trackVital, visitSource } from "@/lib/analytics/track";

/** Homepage sections whose first appearance is recorded. */
const SECTIONS = ["how-it-works", "companions", "focus", "break", "progress", "coming-soon", "faq", "download", "contact"];

const report = (metric: { name: string; value: number }) => trackVital(metric.name, metric.value);

let lastPath = "";

function onClick(e: MouseEvent) {
    const target = e.target instanceof Element ? e.target : null;
    const link = target?.closest("a");
    if (!link) return;
    const href = link.getAttribute("href") ?? "";

    const build = href.split("/releases/latest/download/")[1];
    if (build) {
        const placement = link.closest("#other-platforms-list")
            ? "other_platforms"
            : link.closest("header")
              ? "header"
              : link.closest("#download")
                ? "banner"
                : link.closest("[role=alert]")
                  ? "error_screen"
                  : "hero";
        track("download_click", { build, placement });
        flush();
        return;
    }

    const area = link.closest("#site-menu")
        ? "menu"
        : link.closest("header")
          ? "header"
          : link.closest("footer")
            ? "footer"
            : null;
    if (area) track("nav_click", { label: link.textContent?.trim() || href, area });
}

/** "toggle" does not bubble, so it is caught on the way down. */
function onToggle(e: Event) {
    const el = e.target;
    if (el instanceof HTMLDetailsElement && el.open && el.closest("#faq")) {
        track("faq_open", { question: el.querySelector("summary")?.textContent?.trim() ?? "" });
    } else if (el instanceof HTMLElement && el.id === "other-platforms-list" && (e as ToggleEvent).newState === "open") {
        track("other_platforms_open");
    }
}

/** Records page views, sections reached, clicks and speed for the team's dashboard. */
export default function AnalyticsTracker() {
    const pathname = usePathname();
    useReportWebVitals(report);

    useEffect(() => {
        visitSource();
        const leaving = () => document.visibilityState === "hidden" && flush();
        document.addEventListener("click", onClick, true);
        document.addEventListener("toggle", onToggle, true);
        document.addEventListener("visibilitychange", leaving);
        window.addEventListener("pagehide", flush);
        return () => {
            document.removeEventListener("click", onClick, true);
            document.removeEventListener("toggle", onToggle, true);
            document.removeEventListener("visibilitychange", leaving);
            window.removeEventListener("pagehide", flush);
        };
    }, []);

    useEffect(() => {
        if (lastPath !== pathname) {
            lastPath = pathname;
            track("page_view", { path: pathname });
        }
        const seen = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    seen.unobserve(entry.target);
                    track("section_view", { section: entry.target.id });
                }
            },
            // Counted once it is well into the screen, not on its first pixel.
            { rootMargin: "0px 0px -35% 0px" },
        );
        for (const id of SECTIONS) {
            const el = document.getElementById(id);
            if (el) seen.observe(el);
        }
        return () => seen.disconnect();
    }, [pathname]);

    return null;
}
