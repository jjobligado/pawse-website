import type { ReactNode } from "react";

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

const CODE = "whitespace-nowrap rounded bg-control-track px-1.5 py-0.5 text-xs text-ink";

const PLATFORM_WARNINGS = [
    {
        name: "Windows",
        steps: (
            <>
                When you see &ldquo;Windows protected your PC,&rdquo; select{" "}
                <em>More info</em>, then <em>Run anyway</em>.
            </>
        ),
    },
    {
        name: "macOS",
        steps: (
            <>
                Open PAWSE once. When it&apos;s blocked, go to{" "}
                <em>System Settings → Privacy &amp; Security</em> and select{" "}
                <em>Open Anyway</em>.
            </>
        ),
    },
    {
        name: "Linux",
        steps: (
            <>
                Allow the AppImage to run as a program in <em>Properties</em> (or use{" "}
                <code className={CODE}>chmod +x</code>). On Ubuntu or Debian, install the{" "}
                <code className={CODE}>.deb</code> package instead.
            </>
        ),
    },
] as const;

/*
 * Answers use only product facts confirmed by the team (Nov 2026). Update this
 * list when anything changes (pricing, code signing, accounts, platforms).
 * Keep "plain" aligned with "answer" for search engines.
 *
 * Tone: helpful and polite, but short. Lead with the answer, then the one
 * detail the reader needs next.
 */
export const FAQS: readonly FaqItem[] = [
    {
        id: "pomodoro",
        category: "basics",
        question: "What is the Pomodoro Technique?",
        plain: "It's a time management method where you work in focused rounds, usually 25 minutes long, with a short break after each one. PAWSE times each round for you.",
        answer: (
            <>
                It&apos;s a time management method where you work in focused rounds,
                usually 25 minutes long, with a short break after each one. PAWSE times
                each round for you.
            </>
        ),
    },
    {
        id: "free",
        category: "basics",
        question: "Is PAWSE free?",
        plain: "Yes, PAWSE is free to download.",
        answer: <>Yes, PAWSE is free to download.</>,
    },
    {
        id: "platforms",
        category: "basics",
        question: "What operating systems does PAWSE support?",
        plain: "PAWSE is available for Windows 10 and 11, macOS (Apple Silicon and Intel), and Linux (.AppImage and .deb).",
        answer: (
            <>
                PAWSE is available for Windows 10 and 11, macOS (Apple Silicon and
                Intel), and Linux (.AppImage and .deb).
            </>
        ),
    },
    {
        id: "install-warning",
        category: "setup",
        question: "Why do I see a security warning?",
        plain: "PAWSE isn't verified (code-signed) yet, so your computer may show a warning the first time you open it. For your safety, please download PAWSE only from this website. Windows: when you see \"Windows protected your PC,\" select More info, then Run anyway. macOS: open PAWSE once; when it's blocked, go to System Settings, Privacy & Security, and select Open Anyway. Linux: allow the AppImage to run as a program in Properties (or use chmod +x), or install the .deb package on Ubuntu or Debian.",
        answer: (
            <>
                <p>
                    PAWSE isn&apos;t verified (code-signed) yet, so your computer may show a
                    warning the first time you open it. For your safety, please download
                    PAWSE only from this website. Here&apos;s how to continue:
                </p>
                <ul className="mt-3 flex flex-col gap-2 list-disc pl-5 marker:text-ink-soft">
                    {PLATFORM_WARNINGS.map((item) => (
                        <li key={item.name}>
                            <strong className="font-semibold text-ink">{item.name}:</strong>{" "}
                            {item.steps}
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
        plain: "No, PAWSE does not require an account. However, an option to create one is coming soon.",
        answer: (
            <>
                No, PAWSE does not require an account. However, an option to create one
                is coming soon.
            </>
        ),
    },
    {
        id: "offline",
        category: "setup",
        question: "Does PAWSE work offline?",
        plain: "Yes, PAWSE works offline. Your sessions and stats are saved on your computer, not online.",
        answer: (
            <>
                Yes, PAWSE works offline. Your sessions and stats are saved on your
                computer, not online.
            </>
        ),
    },
    {
        id: "session-length",
        category: "sessions",
        question: "Can I change the session length?",
        plain: "Not yet. For now, each companion has its own session length: Ginger is 15 minutes, Tux is 25, and Void is 50. Custom session lengths are coming soon.",
        answer: (
            <>
                Not yet. For now, each companion has its own session length: Ginger is 15
                minutes, Tux is 25, and Void is 50. Custom session lengths are coming
                soon.
            </>
        ),
    },
    {
        id: "notifications",
        category: "sessions",
        question: "Will PAWSE tell me when a session ends?",
        plain: "Yes, PAWSE plays a sound and shows a notification when each session ends.",
        answer: <>Yes, PAWSE plays a sound and shows a notification when each session ends.</>,
    },
    {
        id: "feedback",
        category: "sessions",
        question: "How do I report a bug or suggest a feature?",
        plain: "We'd love to hear from you. Please use the contact form below and include \"Bug\" or \"Feature\" in the subject so we can find it quickly.",
        answer: (
            <>
                We&apos;d love to hear from you. Please use the{" "}
                <a
                    href="#contact"
                    className="font-medium text-ink link-underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                >
                    contact form below
                </a>{" "}
                and include &ldquo;Bug&rdquo; or &ldquo;Feature&rdquo; in the subject so we
                can find it quickly.
            </>
        ),
    },
];
