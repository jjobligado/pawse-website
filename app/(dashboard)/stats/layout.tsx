import type { Metadata } from "next";

export const metadata: Metadata = { title: "Stats", robots: { index: false, follow: false } };

export default function StatsLayout({ children }: { children: React.ReactNode }) {
    return <main className="flex-1 bg-sky-50">{children}</main>;
}
