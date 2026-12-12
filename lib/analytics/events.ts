/** Every event the site may record, with the only properties each one may carry. */
export const EVENTS = {
    page_view: ["path"],
    section_view: ["section"],
    nav_click: ["label", "area"],
    faq_open: ["question"],
    skip_intro: [],
    motion_toggle: ["to"],
    download_click: ["build", "placement"],
    other_platforms_open: [],
    send_to_desktop: [],
    contact_sent: [],
    contact_failed: ["reason"],
    not_found: ["path"],
    page_error: ["path"],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENTS;

export const VITALS = ["LCP", "INP", "CLS", "FCP", "TTFB"];
