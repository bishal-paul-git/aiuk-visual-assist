"use client";

import { RouteError } from "@/components/shared/route-error";

export default function ClientError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return <RouteError error={error} retry={unstable_retry} back={{ href: "/client", label: "Back to the portal" }} />;
}
