"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import {
    authConfigured,
    hashIp,
    isSignedIn,
    newSession,
    passwordMatches,
    SESSION_COOKIE,
    SESSION_DAYS,
} from "@/lib/analytics/auth";
import { statsDay, statsDb } from "@/lib/analytics/db";

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

export async function signIn(_: string, form: FormData): Promise<string> {
    if (!authConfigured()) return "STATS_PASSWORD and STATS_SESSION_SECRET (16 characters or more) are not set.";
    const db = statsDb();
    if (!db) return "The database is not configured.";

    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const ip_hash = hashIp(ip);
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
    await db.from("login_attempts").delete().lt("at", since);
    // Recorded before the password is checked, so many guesses sent at once all count.
    const { error: failed } = await db.from("login_attempts").insert({ ip_hash });
    const { count, error } = await db
        .from("login_attempts")
        .select("*", { count: "exact", head: true })
        .eq("ip_hash", ip_hash)
        .gte("at", since);
    if (failed || error) return "Could not check the sign-in. Has 0002_dashboard.sql been run?";
    if ((count ?? 0) > MAX_ATTEMPTS) return `Too many attempts. Try again in ${WINDOW_MINUTES} minutes.`;
    if (!passwordMatches(String(form.get("password") ?? ""))) return "That password is not right.";

    await db.from("login_attempts").delete().eq("ip_hash", ip_hash);
    const jar = await cookies();
    const options = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;
    jar.set(SESSION_COOKIE, newSession(), { ...options, maxAge: SESSION_DAYS * 86_400 });
    // This is a team device: /api/track stops counting it.
    jar.set("pawse_owner", "1", { ...options, maxAge: 365 * 86_400 });
    revalidatePath("/stats");
    return "";
}

export async function signOut() {
    (await cookies()).delete(SESSION_COOKIE);
    revalidatePath("/stats");
}

// Each action checks the session itself: they can be called without the page.
export async function addNote(form: FormData) {
    if (!(await isSignedIn())) return;
    const text = String(form.get("text") ?? "").trim().slice(0, 140);
    const day = String(form.get("day") ?? "") || statsDay();
    if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    await statsDb()?.from("notes").insert({ day, text });
    revalidatePath("/stats");
}

export async function deleteNote(form: FormData) {
    if (!(await isSignedIn())) return;
    const id = Number(form.get("id"));
    if (Number.isInteger(id)) await statsDb()?.from("notes").delete().eq("id", id);
    revalidatePath("/stats");
}
