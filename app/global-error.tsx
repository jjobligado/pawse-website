"use client"; // Error boundaries must be Client Components

import ErrorScreen from "@/components/error-screen";
import "./globals.css";

/** The whole app broke: this replaces the root layout, so it brings its own page. */
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
    return (
        <html lang="en">
            <body className="min-h-screen flex flex-col justify-center bg-white">
                <title>Something Went Wrong · PAWSE</title>
                <ErrorScreen retry={retry} />
            </body>
        </html>
    );
}
