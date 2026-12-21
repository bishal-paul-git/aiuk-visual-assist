"use client";

import { useEffect } from "react";
import Link from "next/link";
import { OctagonAlert } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";

/**
 * The fallback for a route segment that threw while rendering. Says what
 * happened in plain words, offers a retry (re-renders the segment) and a way
 * back. The error digest is shown small so support can find it in the logs.
 */
export function RouteError({
  error,
  retry,
  title = "Something went wrong",
  body = "This page could not be shown. Nothing you did has been lost. Try again, or go back.",
  back,
}: {
  error: Error & { digest?: string };
  retry: () => void;
  title?: string;
  body?: string;
  back?: { href: string; label: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-12 text-center" role="alert">
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger" aria-hidden>
        <OctagonAlert className="size-6" />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-2">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="primary" size="lg" onClick={retry}>
          Try again
        </Button>
        {back && (
          <Link href={back.href} className={buttonClass("secondary", "lg")}>
            {back.label}
          </Link>
        )}
      </div>
      {error.digest && <p className="mt-6 font-mono text-[11px] text-muted">Error reference {error.digest}</p>}
    </div>
  );
}
