import { Loader2 } from "lucide-react";
import { cx } from "./cx";

/** Only inside a button or a status chip. A page that is loading shows a Skeleton instead. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role={label ? "status" : undefined} className="inline-flex items-center gap-2">
      <Loader2 className={cx("size-4 shrink-0 animate-spin", className)} aria-hidden />
      {label}
    </span>
  );
}
