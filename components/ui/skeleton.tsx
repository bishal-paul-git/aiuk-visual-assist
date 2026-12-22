import type { ReactNode } from "react";
import { cx } from "./cx";

/** A grey block the shape of what is loading. Hidden from assistive technology; wrap the page in aria-busy. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx("block animate-pulse rounded-md bg-line/70", className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cx("space-y-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cx("h-3.5", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** A page-level placeholder: title row, then cards. `label` is read by screen readers. */
export function PageSkeleton({ label = "Loading", cards = 3, children }: { label?: string; cards?: number; children?: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="animate-in">
      <span className="sr-only">{label}…</span>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      {children ?? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="rounded-lg border border-line bg-surface p-4">
              <Skeleton className="mb-3 h-3.5 w-24" />
              <SkeletonText lines={3} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
