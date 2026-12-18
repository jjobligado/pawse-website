"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import HomeLink from "@/components/home-link";
import MotionSwitch from "@/components/motion-switch";
import { usePathname, useRouter } from "next/navigation";
import { usePlatform } from "@/hooks/use-platform";
import { smoothScrollTo } from "@/lib/smooth-scroll";
import { buttonClasses, buttonLabelClasses } from "@/components/ui/button";

export default function Header() {
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState<string>("");
    const [onFooter, setOnFooter] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [isDownloadPressed, setIsDownloadPressed] = useState(false);
    const { platform: detectedPlatform, config: platformInfo } = usePlatform();
    // The header persists across page navigations, so the scrollspy re-binds per page.
    const pathname = usePathname();
    const router = useRouter();
    const isHome = pathname === "/";
    const menuRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const closeTimer = useRef<number | undefined>(undefined);
    // Pressing the hamburger with a mouse after hovering it open keeps the menu open (touch and keyboard toggle it).
    const mouseOpened = useRef(false);

    // Hover opens the menu (mouse only: a tap on a phone opens it through the button, natively). It hangs from the
    // button's right edge, lined up with the page's padding, and closes shortly after the pointer leaves both.
    const openMenuOnHover = (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        const menu = menuRef.current;
        const button = menuButtonRef.current;
        if (!menu || !button || menu.matches(":popover-open")) return;
        const rect = button.getBoundingClientRect();
        // Flush under the navbar (1px up, over its bottom line), so the two read as one piece.
        menu.style.top = `${button.closest("header")!.getBoundingClientRect().bottom - 1}px`;
        // The button hangs 12px past the padding (-mr-3) so its icon lines up with the logo on the left.
        menu.style.right = `${document.documentElement.clientWidth - rect.right + 12}px`;
        menu.showPopover();
        mouseOpened.current = true;
    };
    const closeMenuOnLeave = (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => {
            if (menuRef.current?.matches(":popover-open")) menuRef.current.hidePopover();
            mouseOpened.current = false;
        }, 160);
    };

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 10);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Scrollspy: watch EVERY homepage section (not only the linked ones) so the
    // highlight clears while reading sections outside every link's range (the hero,
    // the download banner...) instead of sticking on the last linked one.
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActiveSection(entry.target.id);
                    }
                });
            },
            {
                rootMargin: "-20% 0px -55% 0px",
                threshold: 0,
            }
        );

        document.querySelectorAll("main section[id]").forEach((el) => observer.observe(el));

        // The site footer clears every highlight as soon as it fills the lower third
        // of the screen (its top above 65% of the viewport), well before the band
        // above would reach it, and gives it back when you scroll up past that line.
        const footer = document.querySelector("main ~ footer");
        const footerObserver = new IntersectionObserver(
            ([entry]) => setOnFooter(entry.isIntersecting),
            { rootMargin: "0px 0px -35% 0px", threshold: 0 }
        );
        if (footer) footerObserver.observe(footer);

        return () => {
            observer.disconnect();
            footerObserver.disconnect();
        };
    }, [pathname]);

    // "/#id" so the links also work from About / Privacy / Terms (they go back to the homepage).
    // `sections`: every section the link stays highlighted for (defaults to its own id).
    // Features is the whole tour, Meet Your Companions through the Dashboard.
    const navLinks: { label: string; id: string; sections?: string[] }[] = [
        { label: "How It Works", id: "how-it-works" },
        { label: "Features", id: "companions", sections: ["companions", "focus", "break", "progress"] },
        { label: "Coming Soon", id: "coming-soon" },
        { label: "FAQ", id: "faq" },
        { label: "Contact Us", id: "contact" },
    ];

    const handleDownloadClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        setIsDownloadPressed(true);
        window.setTimeout(() => setIsDownloadPressed(false), 180);

        if (platformInfo.isMobileShare) {
            e.preventDefault();
            const heroCTA = document.getElementById("hero-cta");
            if (heroCTA) {
                smoothScrollTo(heroCTA);
            } else {
                // Not on the homepage: go to its download area instead.
                router.push("/#hero-cta");
            }
        }
    };

    // On the homepage, smooth-scroll in place; elsewhere let the link navigate to "/#id".
    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        const targetElement = document.getElementById(id);
        if (targetElement) {
            e.preventDefault();
            smoothScrollTo(targetElement);
            window.history.pushState(null, "", `#${id}`);
        }
    };

    return (
        <header
            className={`sticky top-0 z-50 w-full h-[64px] backdrop-blur-md border-b transition-colors duration-150 hover:bg-white ${
                // Solid while the pointer is over the bar (hover) or the menu hangs from it, so the bar is already the
                // menu's colour by the time the menu opens (the page no longer shows through)
                menuOpen ? "bg-white lg:bg-white/85" : "bg-white/85"
            } ${
                scrolled ? "border-stroke" : "border-transparent"
            }`}
        >
            <div className="w-full h-full flex py-2 relative px-4 min-[360px]:px-6 sm:px-12 md:px-14 lg:px-20 max-w-chrome mx-auto justify-between items-center">
                {/* Brand / Logo */}
                {/* Cat + wordmark are one unit: they lift 2px together on hover; pressing settles them and dims the pair */}
                <HomeLink className="pawse-logo flex items-center gap-2 sm:gap-2.5 shrink-0 rounded transition-[translate,opacity] duration-(--duration-short) ease-out motion-safe:hover:-translate-y-0.5 active:translate-y-0 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-4">
                    <Image
                        src="/images/logo-mark.png"
                        alt=""
                        width={216}
                        height={184}
                        className="h-[20px] sm:h-[25px] w-auto object-contain [image-rendering:pixelated]"
                        priority
                    />
                    <span aria-hidden="true" className="font-pixel text-xl min-[360px]:text-2xl sm:text-3xl font-bold text-ink leading-none flex items-center">
                        {[..."PAWSE"].map((ch, i) => (
                            <span key={i} className="pawse-letter">
                                {ch}
                            </span>
                        ))}
                    </span>
                    <span className="sr-only">PAWSE home</span>
                </HomeLink>

                {/* Nav Links (Visible on laptops & desktops where space permits) */}
                <nav aria-label="Main" className="hidden lg:flex absolute left-1/2 -translate-x-1/2 items-center gap-4 xl:gap-9">
                    {navLinks.map((link) => {
                        const isActive = isHome && !onFooter && (link.sections ?? [link.id]).includes(activeSection);
                        return (
                            <Link
                                key={link.id}
                                href={`/#${link.id}`}
                                onClick={(e) => handleNavClick(e, link.id)}
                                aria-current={isActive ? "location" : undefined}
                                className={`relative whitespace-nowrap text-[13px] xl:text-sm tracking-[0.02em] rounded-sm transition-[color,opacity] duration-(--duration-micro) active:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-4 ${
                                    isActive
                                        ? "text-black [-webkit-text-stroke:0.35px_currentColor]"
                                        : "text-muted hover:text-black hover:[-webkit-text-stroke:0.35px_currentColor]"
                                }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex items-center gap-1 min-[360px]:gap-2 lg:gap-3 xl:gap-4">
                {/* Quiet on purpose, so Download stays the one button. Phones and tablets have it in the menu. */}
                <MotionSwitch className="max-lg:hidden rounded-sm text-[13px] text-muted hover:text-black focus-visible:ring-offset-4 max-xl:text-[11px] max-xl:leading-[1.15] max-xl:text-right" labelClassName="max-xl:w-11 max-xl:whitespace-normal" />

                {/* Charcoal Download Button: a plain <a>, not next/link (Link prefetches its href as a page; installers are files) */}
                <a
                    suppressHydrationWarning
                    href={platformInfo.href}
                    download={platformInfo.fileName}
                    onClick={handleDownloadClick}
                    data-os={detectedPlatform}
                    // Visible text stays "Download"; the accessible name says which file ("Download PAWSE for Windows").
                    aria-label={
                        platformInfo.isMobileShare
                            ? "Download PAWSE"
                            : platformInfo.label.replace("Download", "Download PAWSE")
                    }
                    className={buttonClasses({ variant: "ink", pressed: isDownloadPressed })}
                >
                    <span className={buttonLabelClasses("header")}>
                        Download
                    </span>
                </a>

                {/* Phones and tablets: the section links, in a native popover (closes on outside click and Escape). A mouse opens it on hover. */}
                <div className="contents" onPointerEnter={openMenuOnHover} onPointerLeave={closeMenuOnLeave}>
                    <button
                        ref={menuButtonRef}
                        type="button"
                        popoverTarget="site-menu"
                        aria-label="Menu"
                        onClick={(e) => {
                            // Already opened by hovering: the press keeps it open instead of toggling it shut.
                            if (mouseOpened.current && menuRef.current?.matches(":popover-open")) e.preventDefault();
                            mouseOpened.current = false;
                        }}
                        className="lg:hidden -mr-3 flex items-center justify-center w-10 h-10 rounded-control text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M4 7h16M4 12h16M4 17h16" />
                        </svg>
                    </button>
                    <nav
                        ref={menuRef}
                        id="site-menu"
                        popover="auto"
                        onToggle={(e) => setMenuOpen(e.newState === "open")}
                        aria-label="Main"
                        className="lg:hidden fixed inset-auto top-[63px] right-3 m-0 w-[min(224px,calc(100vw_-_24px))] rounded-b-card rounded-t-none border border-t-0 border-stroke bg-white px-2 pb-2 pt-1 shadow-[0_14px_24px_-12px_rgb(20_20_20/0.16)]"
                    >
                        {navLinks.map((link) => (
                            <Link
                                key={link.id}
                                href={`/#${link.id}`}
                                onClick={(e) => {
                                    e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
                                    handleNavClick(e, link.id);
                                }}
                                className="block rounded-control px-3.5 py-2.5 text-sm text-ink transition-colors duration-(--duration-micro) hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            >
                                {link.label}
                            </Link>
                        ))}
                        {/* Set apart from the links by a hairline and its own padding */}
                        <div role="separator" className="mx-3.5 my-2 h-px bg-stroke" />
                        <MotionSwitch className="w-full justify-between rounded-control px-3.5 py-2.5 text-sm text-muted" />
                    </nav>
                </div>
                </div>
            </div>
        </header>
    );
}
