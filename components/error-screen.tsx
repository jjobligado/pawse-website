"use client";

import TrackOnce from "@/components/track-once";
import { buttonClasses, buttonLabelClasses } from "@/components/ui/button";
import { DESKTOP_DOWNLOADS } from "@/hooks/use-platform";

/**
 * What the visitor sees if the page breaks, typically because part of it failed
 * to arrive on a shaky connection: try again, or go straight to the installers.
 */
export default function ErrorScreen({ retry }: { retry: () => void }) {
    return (
        <section role="alert" className="w-full max-w-content mx-auto px-6 md:px-12 py-20 md:py-28 flex flex-col items-center text-center">
            <TrackOnce name="page_error" />
            <h1 className="font-pixel text-display-md font-semibold text-ink text-balance">Something Went Wrong</h1>
            <p className="mt-4 max-w-[460px] text-base text-muted leading-relaxed text-balance">
                This page didn&apos;t load properly. Check your connection and try again.
            </p>
            <button type="button" onClick={retry} className={buttonClasses({ className: "mt-8" })}>
                <span className={buttonLabelClasses("md")}>Try Again</span>
            </button>
            <p className="mt-6 text-sm text-muted">
                Or download PAWSE directly:{" "}
                {DESKTOP_DOWNLOADS.map((d, i) => (
                    <span key={d.id}>
                        {i > 0 && " · "}
                        <a href={d.href} download={d.fileName} className="font-medium text-ink link-underline">
                            {d.name} ({d.extension})
                        </a>
                    </span>
                ))}
            </p>
        </section>
    );
}
