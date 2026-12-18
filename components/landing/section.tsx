import type { ReactNode } from "react";

/** Vertical rhythm for landing sections: the same on every section, so each gap reads the same. */
export const SECTION_SPACING = "py-16 md:py-24 lg:py-28";

/**
 * Extra room above a section that follows the hero's desk. The desk's legs fade out a width-dependent distance
 * above the section's edge (about 45px on a split screen, 80px full width), so the usual 64-112px of padding left
 * the gap too tight at narrow widths. A flat 112px on top keeps it 150-190px at every width, as on a full screen.
 */
export const SECTION_AFTER_DESK = "pt-28 md:pt-28 lg:pt-28";

/** Gap between a section's header (title + subtitle) and its main content. */
export const SECTION_GAP = "gap-10 md:gap-12";

interface SectionProps {
    id?: string;
    children: ReactNode;
    /** Layout utilities for the section's content (flex direction, gap, alignment). */
    className?: string;
    /** Extra classes on the <section> itself (padding, background). */
    sectionClassName?: string;
}

/** Shared landing section: one max width, one side gutter, one vertical rhythm. */
export default function Section({
    id,
    children,
    className = `flex flex-col items-stretch ${SECTION_GAP}`,
    sectionClassName = "",
}: SectionProps) {
    return (
        <section
            id={id}
            className={`scroll-mt-20 w-full max-w-content mx-auto px-6 md:px-12 lg:px-20 bg-white ${SECTION_SPACING} ${sectionClassName} ${className}`}
        >
            {children}
        </section>
    );
}
