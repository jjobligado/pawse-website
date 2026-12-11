/**
 * Pixel art as SVG path data. One <path> per colour instead of one <rect> per
 * pixel run: the same pixels, with a small fraction of the elements for the
 * browser to style (the homepage had over 8,000 rects).
 */
export const rectPath = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
