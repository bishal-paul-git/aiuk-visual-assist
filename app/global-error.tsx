"use client";

import { RouteError } from "@/components/shared/route-error";
import "./globals.css";

/** Last resort when the root layout itself fails: must render its own <html>. */
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <html lang="en-GB">
      <body className="min-h-full bg-canvas">
        <RouteError error={error} retry={unstable_retry} back={{ href: "/", label: "Go to Visual Assist" }} />
      </body>
    </html>
  );
}
