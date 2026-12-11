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
 * Static on purpose: no entrance animation, and one fixed snapshot of a week
 * (today is always Saturday), so every visitor sees the same chart on any day.
 * The numbers are illustrative, and each card's state is worked out from them
 * the way settings.js does it.
 */

// A believable week of focus (seconds), Sunday first, with a clear best day (Thu).
// The last entry is today, so it also drives the Daily Focus card.
const WEEK = [
    45 * 60, // Sun
    70 * 60, // Mon
    125 * 60, // Tue
    80 * 60, // Wed
    160 * 60, // Thu
    55 * 60, // Fri
    112 * 60, // Sat (today)
];
const TODAY_INDEX = 6;
const TODAY_SECONDS = WEEK[TODAY_INDEX];
// The app compares today with the all-time daily average, not this week's
const DAILY_AVERAGE = 1 * 3600 + 35 * 60;
// Every day of the sample week has focus time, so the streak covers at least all 7
const STREAK = 7;
const BEST_STREAK = 9;
const TOP_COMPANION = { name: "Tux", tone: "companion-tux", share: 46 } as const;

export default function DashboardCards() {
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

                <WeeklyFlow week={WEEK} todayIndex={TODAY_INDEX} range="This Week" />
            </div>
        </div>
    );
}
