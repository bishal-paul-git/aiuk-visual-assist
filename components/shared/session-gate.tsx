"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { getTransport } from "@/lib/client/transport";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonClass } from "@/components/ui/button";

/**
 * Loads a session snapshot on the client (query-string routes used by the
 * static demo, where sessions created in the browser have no prerendered page).
 */
export function SessionGate<T>({
  load,
  render,
  missing,
}: {
  load: (t: Awaited<ReturnType<typeof getTransport>>) => Promise<T | undefined>;
  render: (value: T) => ReactNode;
  missing: { title: string; body: string };
}) {
  const [state, setState] = useState<{ status: "loading" } | { status: "ready"; value: T } | { status: "missing" }>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    void getTransport()
      .then(load)
      .then((v) => alive && setState(v ? { status: "ready", value: v } : { status: "missing" }))
      .catch(() => alive && setState({ status: "missing" }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per mount
  }, []);
  if (state.status === "ready") return <>{render(state.value)}</>;
  if (state.status === "loading") {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-canvas p-4" role="status" aria-busy="true" aria-live="polite">
        <span className="sr-only">Loading session…</span>
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="mb-3 h-20 w-full rounded-2xl" />
        <Skeleton className="flex-1 rounded-2xl" />
        <Skeleton className="mt-3 h-20 w-full rounded-2xl" />
      </div>
    );
  }
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <LogoMark className="size-10" />
      <h1 className="mt-5 text-xl font-semibold text-ink">{missing.title}</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-2">{missing.body}</p>
      <Link href="/" className={buttonClass("secondary", "lg", "mt-6")}>
        Go to Visual Assist
      </Link>
    </main>
  );
}
