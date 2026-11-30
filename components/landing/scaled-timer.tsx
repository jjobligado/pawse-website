"use client";

import { useEffect, useRef, useState } from "react";
import TimerWindow, { type TimerMode } from "@/components/app-ui/timer-window";

/** The app window's real size in each mode (components/app-ui/timer-window, .at-win). */
export const TIMER_SIZE: Record<TimerMode, { w: number; h: number }> = {
    default: { w: 294, h: 422 },
    timer: { w: 224, h: 92 },
    cat: { w: 224, h: 232 },
};

/**
 * The app's timer window (Void), laid out at its real size and scaled to fill
 * the width of its box, whatever that is. The box keeps the window's shape.
 */
export default function ScaledTimer({
    mode,
    seconds,
    fish,
    animate = true,
    className = "",
    style,
}: {
    mode: TimerMode;
    seconds: number;
    fish: number;
    animate?: boolean;
    className?: string;
    style?: React.CSSProperties;
}) {
    const { w, h } = TIMER_SIZE[mode];
    const boxRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);
    useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const ro = new ResizeObserver(() => setScale(box.offsetWidth / w));
        ro.observe(box);
        return () => ro.disconnect();
    }, [w]);

    return (
        <div ref={boxRef} className={className} style={{ aspectRatio: `${w} / ${h}`, ...style }}>
            <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
                <TimerWindow cat="void" seconds={seconds} fish={fish} mode={mode} animate={animate} />
            </div>
        </div>
    );
}
