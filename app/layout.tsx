import type { Metadata } from "next";
import { Inter, Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { MOTION_SCRIPT } from "@/lib/motion";
import { HOLD_PLACE_SCRIPT } from "@/lib/keep-place";
import { DEFAULT_SKY_PHASE, SKY_PHASE_CSS, SKY_PHASE_SCRIPT } from "@/lib/sky-phase";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site-config";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const pixelifySans = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
});

// Handwriting for the How It Works wall notes only; never for UI or body copy.
// Self-hosted Latin slice of Gaegu Bold (SIL OFL): the Google build of this Korean
// font is ~240 files, and only the Latin one at 700 is ever used.
const gaegu = localFont({
  src: "./fonts/gaegu-700-latin.woff2",
  weight: "700",
  variable: "--font-gaegu",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  // Lets relative metadata URLs resolve to the real domain. Canonical + og:url are set per page
  // (a canonical here would be inherited by every page and point them all at the homepage).
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    // Other pages set e.g. `title: "Privacy Policy"` → "Privacy Policy · PAWSE"
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "Pomodoro timer",
    "focus timer",
    "desktop productivity app",
    "virtual pet",
    "pixel cat",
    "study timer",
    "Windows",
    "macOS",
    "Linux",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    // Share image: app/opengraph-image.png (1200×630, a capture of the hero; replace it with designed art any time).
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Next.js switches smooth scrolling off while changing pages, so a new page doesn't glide from the old position
      data-scroll-behavior="smooth"
      // The visitor's time of day; the head script below replaces it before the first paint
      data-sky={DEFAULT_SKY_PHASE}
      suppressHydrationWarning // This is to prevent hydration mismatch errors when using server-side rendering with Next.js
      className={`${inter.variable} ${pixelifySans.variable} ${gaegu.variable} h-full antialiased scroll-smooth`}
    >
      <head>
        {/* Per-phase sky colours, switched by <html data-sky> */}
        <style dangerouslySetInnerHTML={{ __html: SKY_PHASE_CSS }} />
        {/* Sets <html data-sky> from the visitor's clock before anything paints, so the windows never start on the wrong sky */}
        <script dangerouslySetInnerHTML={{ __html: SKY_PHASE_SCRIPT }} />
        {/* Sets <html data-motion> before the first paint, so the hero never changes height under the visitor */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
        {/* On a refresh, keeps the page unseen until it is back where it was (lib/keep-place) */}
        <script dangerouslySetInnerHTML={{ __html: HOLD_PLACE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* The public pages add their header and footer in (site)/layout.tsx; the dashboard has neither */}
        {children}
      </body>
    </html>
  );
}
