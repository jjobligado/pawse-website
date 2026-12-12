"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginForm() {
    const [message, action, pending] = useActionState(signIn, "");
    return (
        <form action={action} className="mx-auto flex w-full max-w-xs flex-col gap-3 px-4 py-24">
            <h1 className="font-pixel text-3xl font-semibold text-ink">PAWSE Stats</h1>
            <label htmlFor="password" className="text-sm text-muted">
                Team password
            </label>
            <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="rounded-control border border-stroke bg-white px-3 py-3 text-base text-ink focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
            <button
                type="submit"
                disabled={pending}
                className="cursor-pointer rounded-pill bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
                {pending ? "Signing in..." : "Sign In"}
            </button>
            <p role="alert" className="text-sm text-danger">
                {message}
            </p>
        </form>
    );
}
