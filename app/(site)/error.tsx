"use client"; // Error boundaries must be Client Components

import ErrorScreen from "@/components/error-screen";

/** A page that broke, inside the normal header and footer. */
export default function PageError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
    return <ErrorScreen retry={retry} />;
}
