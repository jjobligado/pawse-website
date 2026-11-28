import type { DesktopOs } from "@/hooks/use-platform";

/**
 * The OS marks (public/images/os). Each PNG is used as a mask over the text
 * colour, so the mark takes currentColor like an icon font: dark in the badge,
 * white when its row is hovered, blue in the FAQ. Transparent parts (Tux's
 * belly) show whatever is behind. Sizes (px) keep the marks optically even,
 * since each logo fills its square differently.
 */
const OS_MARK: Record<DesktopOs, { src: string; size: number }> = {
    windows: { src: "/images/os/windows-logo.png", size: 14 },
    mac: { src: "/images/os/apple-logo.png", size: 16 },
    linux: { src: "/images/os/linux-logo.png", size: 17 },
};

export function OsIcon({ os }: { os: DesktopOs }) {
    const { src, size } = OS_MARK[os];
    return (
        <span
            aria-hidden="true"
            className="inline-block shrink-0 bg-current"
            style={{
                width: size,
                height: size,
                maskImage: `url(${src})`,
                maskSize: "contain",
                maskRepeat: "no-repeat",
                maskPosition: "center",
                WebkitMaskImage: `url(${src})`,
                WebkitMaskSize: "contain",
                WebkitMaskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
            }}
        />
    );
}
