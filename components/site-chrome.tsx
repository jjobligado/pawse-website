import { Analytics } from "@vercel/analytics/next";
import AnalyticsTracker from "@/components/analytics-tracker";
import BackToTop from "@/components/back-to-top";
import Footer from "@/components/footer";
import Header from "@/components/header";
import ScrollToTop from "@/components/scroll-to-top";
import SkyPhaseSync from "@/components/sky-phase-sync";
import SmoothScrollProvider from "@/components/smooth-scroll-provider";
import { KEEP_PLACE_SCRIPT } from "@/lib/keep-place";

/** Everything around a public page: header, footer, scrolling and visit counting. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
    return (
        <>
            <SkyPhaseSync />
            {/* Keyboard users can jump past the header; hidden until focused */}
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-sm focus:font-medium focus:text-ink focus:shadow-elevated focus:outline-none focus:ring-2 focus:ring-accent"
            >
                Skip to content
            </a>
            <SmoothScrollProvider />
            <ScrollToTop />
            <Header />
            <main id="main-content" tabIndex={-1} className="@container flex-1 focus:outline-none">
                {children}
            </main>
            <Footer />
            {/* A refresh stays in place; after the content, so the sections it looks for exist */}
            <script dangerouslySetInnerHTML={{ __html: KEEP_PLACE_SCRIPT }} />
            <BackToTop />
            {/* Vercel Web Analytics: page views, no cookies */}
            <Analytics />
            {/* Our own event counts for the team dashboard (docs/dashboard/PLAN.md) */}
            <AnalyticsTracker />
        </>
    );
}
