"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "./cx";

/**
 * A modal built on the native <dialog>: focus moves inside, Esc and a click on
 * the backdrop close it, and focus returns to where it was. A bottom sheet on
 * phones, centred on larger screens.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  tone = "neutral",
  size = "sm",
  closeLabel = "Close",
  dark = false,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  tone?: "neutral" | "danger";
  size?: "sm" | "md" | "lg";
  closeLabel?: string;
  /** Rendered over the dark customer stage: a lighter backdrop. */
  dark?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      const previous = document.activeElement as HTMLElement | null;
      d.showModal();
      return () => {
        if (d.open) d.close();
        previous?.focus?.();
      };
    }
    if (!open && d.open) d.close();
  }, [open]);

  if (!open) return null;
  const widths = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cx(
        "fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none translate-y-0 rounded-t-2xl bg-surface p-0 text-ink shadow-2xl outline-none",
        "sm:inset-0 sm:m-auto sm:h-fit sm:rounded-2xl",
        widths[size],
        dark ? "backdrop:bg-black/60" : "backdrop:bg-navy/50",
        "open:animate-in",
      )}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 id={titleId} className={cx("text-lg font-semibold", tone === "danger" && "text-danger")}>
            {title}
          </h2>
          {description && (
            <p id={descId} className="mt-1 text-sm text-ink-2">
              {description}
            </p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label={closeLabel} className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink sm:size-9">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {children && <div className="px-5 pt-3 text-sm text-ink-2">{children}</div>}
      {footer && <div className="grid gap-2 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 sm:flex sm:flex-row-reverse sm:pb-5">{footer}</div>}
    </dialog>
  );
}
