"use client";

import { useSyncExternalStore } from "react";
import AnalyticsCard, { PixelNum } from "./analytics-card";
import WeeklyFlow, { formatHm } from "./weekly-flow";

/**
 * The PAWSE Dashboard's three analytics cards and its Weekly Flow chart, lifted
 * out of the app window (like Meet Your Companions shows only the cat buttons).
 *
 * Source of truth: the app's src/renderer/settings.html / settings.css /
 * settings.js (educ-jkescritor/Pawse, main): same colours, fonts, icons
 * (public/app/icons/dashboard-*.svg), card states and copy; numbers use the
 * app's Pixeloid Sans.
 *
 * Scaling (see .dc- in app/globals.css): laid out at the app's real size
 * (its 492px main column) and sized in --u, a fraction of the container's
 * width, so it scales like a picture: height follows width, the three cards
 * always sit in one row.
 *
 * Static on purpose (no entrance animation). The week and "today" follow the
 * visitor's clock; the numbers are illustrative, and each card's state is
 * worked out from them the way settings.js does it.
 */

// A believable week of focus (seconds); today's bar always matches the Daily Focus card
const SAMPLE_WEEK = [4300, 7600, 5800, 9400, 6100, 8300, 3200];
const TODAY_SECONDS = 1 * 3600 + 52 * 60;
// The app compares today with the all-time daily average, not this week's
const DAILY_AVERAGE = 1 * 3600 + 35 * 60;
const STREAK = 6;
const BEST_STREAK = 9;
const TOP_COMPANION = { name: "Tux", tone: "companion-tux", share: 46 } as const;

const subscribe = () => () => {};
const getToday = () => new Date().toDateString();

function weekRange(today: Date) {
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - today.getDay());
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);
    const mon = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
    return `${mon(sunday)} ${sunday.getDate()} - ${mon(saturday)} ${saturday.getDate()}`;
}

export default function DashboardCards() {
    // Null on the server (no date yet); the visitor's date on the client
    const todayKey = useSyncExternalStore(subscribe, getToday, () => null);
    const today = todayKey ? new Date(todayKey) : null;
    const todayIndex = today ? today.getDay() : -1;

    // Past days from the sample, today's real total, nothing yet for the days ahead
    const week = SAMPLE_WEEK.map((s, i) =>
        todayIndex < 0 || i < todayIndex ? s : i === todayIndex ? TODAY_SECONDS : 0
    );
    const focus = formatHm(TODAY_SECONDS);
    const aboveAverage = TODAY_SECONDS > DAILY_AVERAGE;
    const bestStreak = STREAK >= BEST_STREAK;

    return (
        <div className="dc-scale">
            <div
                className="dc"
                role="img"
                aria-label={`The PAWSE Dashboard: today's focus time ${aboveAverage ? "above" : "pacing"} the daily average, a ${STREAK}-day streak, ${TOP_COMPANION.name} as the top companion, and a Weekly Flow chart of focus time per day`}
            >
                <div className="dc-cards" aria-hidden="true">
                    <AnalyticsCard
                        title="Daily Focus"
                        icon="/app/icons/dashboard-hourglass.svg"
                        tone={aboveAverage ? "focus-above" : "focus-below"}
                        value={
                            <>
                                <span><PixelNum>{focus.h}</PixelNum>h</span>
                                <span><PixelNum>{focus.m}</PixelNum>m</span>
                            </>
                        }
                        sub={aboveAverage ? "Above daily average!" : "Pacing your average"}
                    />
                    <AnalyticsCard
                        title="Current Streak"
                        icon="/app/icons/dashboard-streak.svg"
                        tone={bestStreak ? "streak-best" : "streak-active"}
                        value={
                            <>
                                <PixelNum>{STREAK}</PixelNum>
                                <span>{STREAK <= 1 ? "day" : "days"}</span>
                            </>
                        }
                        sub={bestStreak ? "Purr-fect new best!" : `Purr-suing ${BEST_STREAK} days.`}
                    />
                    <AnalyticsCard
                        title="Top Companion"
                        icon="/app/icons/dashboard-paw.svg"
                        tone={TOP_COMPANION.tone}
                        value={<span>{TOP_COMPANION.name}</span>}
                        sub={`Chosen ${TOP_COMPANION.share}% of the time`}
                    />
                </div>

                <WeeklyFlow week={week} todayIndex={todayIndex} range={today ? weekRange(today) : "This Week"} />
            </div>
        </div>
    );
}
