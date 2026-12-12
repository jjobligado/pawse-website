"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";

/** Lets a server component record that it was shown, with the address it was shown at. */
export default function TrackOnce({ name }: { name: "not_found" | "page_error" }) {
    useEffect(() => {
        track(name, { path: window.location.pathname });
    }, [name]);
    return null;
}
