"use client";

import { useState } from "react";

const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "-");
const INPUT = "w-full rounded-control border border-stroke bg-white px-3 py-2 text-sm";

/** Makes a link that shows up under "Our tagged links" when someone follows it. */
export default function LinkBuilder({ site }: { site: string }) {
    const [source, setSource] = useState("");
    const [campaign, setCampaign] = useState("");
    const [copied, setCopied] = useState("");
    const query = new URLSearchParams();
    if (clean(source)) query.set("utm_source", clean(source));
    if (clean(campaign)) query.set("utm_campaign", clean(campaign));
    const link = `${site}/${query.size ? `?${query}` : ""}`;

    return (
        <div className="flex flex-col gap-2">
            <input className={INPUT} aria-label="Where you will post it" placeholder="Where you will post it, e.g. linkedin" value={source} onChange={(e) => setSource(e.target.value)} />
            <input className={INPUT} aria-label="Which post" placeholder="Which post, e.g. launch (optional)" value={campaign} onChange={(e) => setCampaign(e.target.value)} />
            <p className="break-all rounded-control bg-control-track px-3 py-2 text-sm">{link}</p>
            <button
                type="button"
                className="cursor-pointer self-start rounded-pill border border-stroke px-4 py-2 text-sm font-medium"
                onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(link), () => {})}
            >
                {copied === link ? "Copied" : "Copy Link"}
            </button>
        </div>
    );
}
