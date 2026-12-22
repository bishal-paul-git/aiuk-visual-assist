"use client";

import { RouteError } from "@/components/shared/route-error";

export default function AssistError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <main className="flex min-h-[100dvh] flex-col bg-white">
      <RouteError
        error={error}
        retry={unstable_retry}
        title="We couldn't open your session"
        body="Your link is still valid and nothing has been lost. Tap Try again. If it keeps happening, reopen the link from your message."
      />
    </main>
  );
}
