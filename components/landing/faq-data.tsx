import type { ReactNode } from "react";
import { OsIcon } from "./download-options";

export type FaqCategory = "basics" | "setup" | "sessions";

export interface FaqItem {
    id: string;
    category: FaqCategory;
    question: string;
    /** Plain-text answer mirrored into FAQPage JSON-LD structured data. */
    plain: string;
    answer: ReactNode;
}

export const FAQ_GROUPS: readonly { id: FaqCategory; label: string }[] = [
    { id: "basics", label: "Basics" },
    { id: "setup", label: "Setup & Safety" },
    { id: "sessions", label: "Using PAWSE" },
];

const PLATFORM_WARNINGS = [
    {
        os: "windows" as const,
        name: "Windows",
        steps: (
            <>
                If you see &ldquo;Windows protected your PC,&rdquo; select{" "}
                <em>More info</em>, then <em>Run anyway</em>.
            </>
        ),
    },
    {
        os: "mac" as const,
        name: "macOS",
        steps: (
            <>
                Try opening PAWSE once. When it&apos;s blocked, go to{" "}
                <em>System Settings → Privacy &amp; Security</em> and select{" "}
                <em>Open Anyway</em>.
            </>
        ),
    },
    {
        os: "linux" as const,
        name: "Linux",
        steps: (
            <>
                For the AppImage, allow executing in <em>Properties</em> (or{" "}
                <code className="rounded bg-control-track px-1.5 py-0.5 text-xs text-ink">
                    chmod +x
                </code>
                ). On Ubuntu or Debian, install the{" "}
                <code className="rounded bg-control-track px-1.5 py-0.5 text-xs text-ink">
                    .deb
                </code>{" "}
                package directly.
            </>
        ),
    },
] as const;

const PLATFORM_CHIPS = [
    { os: "windows" as const, label: "Windows 10 & 11" },
    { os: "mac" as const, label: "macOS (Apple Silicon & Intel)" },
    { os: "linux" as const, label: "Linux (.AppImage & .deb)" },
] as const;

/*
 * Answers use only product facts confirmed by the team (Nov 2026). Update this
 * list when anything changes (pricing, code signing, accounts, platforms).
 * Keep "plain" aligned with "answer" for search engines.
 */
export const FAQS: readonly FaqItem[] = [
    {
        id: "pomodoro",
        category: "basics",
        question: "What is the Pomodoro Technique?",
        plain: "A way to work in rounds. You focus for a set time, usually 25 minutes, then take a short break. PAWSE times each round for you.",
        answer: (
            <>
                A way to work in rounds. You focus for a set time, usually 25 minutes,
                then take a short break. PAWSE times each round for you.
            </>
        ),
    },
    {
        id: "free",
        category: "basics",
        question: "Is PAWSE free?",
        plain: "Yes. PAWSE is free to download.",
        answer: <>Yes. PAWSE is free to download.</>,
    },
    {
        id: "platforms",
        category: "basics",
        question: "What computers can I use PAWSE on?",
        plain: "Windows 10 and 11, macOS (Apple Silicon and Intel), and Linux (.AppImage and .deb).",
        answer: (
            <>
                <p>Windows, macOS, and Linux.</p>
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Supported operating systems">
                    {PLATFORM_CHIPS.map((chip) => (
                        <li
                            key={chip.label}
                            className="inline-flex items-center gap-1.5 rounded-chip border border-stroke bg-white px-2.5 py-1 text-xs font-medium text-ink"
                        >
                            <span className="text-[#1A6CA3]">
                                <OsIcon os={chip.os} />
                            </span>
                            <span>{chip.label}</span>
                        </li>
                    ))}
                </ul>
            </>
        ),
    },
    {
        id: "install-warning",
        category: "setup",
        question: "Why do I see a security warning?",
        plain: "PAWSE isn't verified (code-signed) yet, so your computer may warn you the first time you open it. Download it only from this website, then follow the steps for your system. On Windows, select More info, then Run anyway. On macOS, try opening PAWSE once; when it's blocked, go to System Settings, Privacy & Security, and select Open Anyway. On Linux, make the AppImage executable before opening it, or install the .deb package on Ubuntu or Debian.",
        answer: (
            <>
                <p>
                    PAWSE isn&apos;t verified (code-signed) yet, so your computer may warn
                    you the first time you open it. Download it only from this website,
                    then follow the steps for your system.
                </p>
                <ul className="mt-3 flex flex-col gap-2">
                    {PLATFORM_WARNINGS.map((item) => (
                        <li
                            key={item.os}
                            className="flex items-start gap-3 rounded-control border border-stroke bg-white px-3.5 py-2.5 text-body-sm"
                        >
                            <span
                                aria-hidden="true"
                                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-[#EAF5FD] text-[#1A6CA3]"
                            >
                                <OsIcon os={item.os} />
                            </span>
                            <div>
                                <strong className="font-semibold text-ink">
                                    {item.name}:
                                </strong>{" "}
                                {item.steps}
                            </div>
                        </li>
                    ))}
                </ul>
            </>
        ),
    },
    {
        id: "account",
        category: "setup",
        question: "Do I need an account?",
        plain: "No. Download it and start a session. Optional profiles are coming soon.",
        answer: <>No. Download it and start a session. Optional profiles are coming soon.</>,
    },
    {
        id: "offline",
        category: "setup",
        question: "Does PAWSE work offline?",
        plain: "Yes. Your sessions and stats are saved on your computer, not online.",
        answer: <>Yes. Your sessions and stats are saved on your computer, not online.</>,
    },
    {
        id: "session-length",
        category: "sessions",
        question: "Can I change the session length?",
        plain: "Not yet. Each companion has a set length: Ginger 15 minutes, Tux 25, and Void 50. Custom lengths are coming soon.",
        answer: (
            <>
                Not yet. Each companion has a set length: Ginger 15 minutes, Tux 25, and
                Void 50. Custom lengths are coming soon.
            </>
        ),
    },
    {
        id: "notifications",
        category: "sessions",
        question: "Will PAWSE tell me when a session ends?",
        plain: "Yes, with a sound and a notification.",
        answer: <>Yes, with a sound and a notification.</>,
    },
    {
        id: "feedback",
        category: "sessions",
        question: "How do I report a bug or suggest a feature?",
        plain: "Use the contact form below and put \"Bug\" or \"Feature\" in the subject.",
        answer: (
            <>
                Use the{" "}
                <a
                    href="#contact"
                    className="font-medium text-ink link-underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                >
                    contact form below
                </a>{" "}
                and put &ldquo;Bug&rdquo; or &ldquo;Feature&rdquo; in the subject.
            </>
        ),
    },
];
