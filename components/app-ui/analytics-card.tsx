/* eslint-disable @next/next/no-img-element -- the app's 32x32 pixel-art SVGs, drawn inside a scaled replica */

import type { ReactNode } from "react";

/**
 * One of the PAWSE Dashboard's three analytics cards (Daily Focus, Current
 * Streak, Top Companion), as the app's settings.html / settings.css draw it
 * (educ-jkescritor/Pawse, main): a title, a white pixel icon on a glowing
 * badge, a pixel value and a one-line subtext.
 *
 * The tone is the card's state in the app (e.g. #today-focus-card.above-avg-focus,
 * #streak-card.active-streak, #top-companion-card.tuxedo_cat). Each tone only
 * sets colour variables (.dc-tone-* in app/globals.css): card gradient, title,
 * subtext and badge.
 */

export type AnalyticsTone =
    | "focus-above"
    | "focus-below"
    | "streak-active"
    | "streak-best"
    | "companion-tux"
    | "companion-ginger"
    | "companion-void";

type AnalyticsCardProps = {
    title: string;
    /** The app's icon (public/app/icons/dashboard-*.svg) */
    icon: string;
    tone: AnalyticsTone;
    /** The pixel value row; use <PixelNum> for the digits */
    value: ReactNode;
    sub: string;
};

export default function AnalyticsCard({ title, icon, tone, value, sub }: AnalyticsCardProps) {
    return (
        <div className={`dc-card dc-tone-${tone}`}>
            <div className="dc-card-title">{title}</div>
            <div className="dc-icon">
                <img src={icon} alt="" />
            </div>
            <div className="dc-card-body">
                <div className="dc-value">{value}</div>
                <span className="dc-sub">{sub}</span>
            </div>
        </div>
    );
}

/** Digits in the app's Pixeloid Sans (font-pixel-num-20-bold) */
export function PixelNum({ children }: { children: ReactNode }) {
    return <span className="dc-num">{children}</span>;
}
