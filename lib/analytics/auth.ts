/** Server only: the dashboard's one shared password and signed login cookie. */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "pawse_stats";
export const SESSION_DAYS = 30;

export const authConfigured = () =>
    !!process.env.STATS_PASSWORD && (process.env.STATS_SESSION_SECRET?.length ?? 0) >= 16;

const sign = (value: string) =>
    createHmac("sha256", process.env.STATS_SESSION_SECRET ?? "").update(value).digest("hex");

/** Compares without leaking, through timing, how much of a guess was right. */
const same = (a: string, b: string) =>
    timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const passwordMatches = (guess: string) => authConfigured() && same(guess, process.env.STATS_PASSWORD!);

/** Changing the password or the secret signs everyone out. */
const signature = (expires: string) => sign(`${expires}.${process.env.STATS_PASSWORD}`);

export function newSession() {
    const expires = String(Date.now() + SESSION_DAYS * 86_400_000);
    return `${expires}.${signature(expires)}`;
}

export async function isSignedIn() {
    // Read first, so the page is always built per request, even where no password is set yet.
    const value = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!authConfigured()) return false;
    const [expires, mac] = value?.split(".") ?? [];
    return !!mac && Number(expires) > Date.now() && same(mac, signature(expires));
}

export const hashIp = (ip: string) => sign(`ip:${ip}`);
