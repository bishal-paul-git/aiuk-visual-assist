"use client";

import { RouteError } from "@/components/shared/route-error";

export default function ConsoleError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <RouteError error={error} retry={unstable_retry} title="The console couldn't load this" body="The session is still running on the server; only this view failed. Try again, or go back to the queue." back={{ href: "/console", label: "Back to queue" }} />;
}
