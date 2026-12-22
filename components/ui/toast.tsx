"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert, X } from "lucide-react";
import { cx } from "./cx";

export interface ToastItem {
  id: string;
  tone: "info" | "ok" | "warn" | "danger";
  title: string;
  body?: string;
  /** Milliseconds before it goes by itself. Errors stay until dismissed. */
  duration?: number;
}

export type ToastAction = { type: "add"; toast: ToastItem } | { type: "dismiss"; id: string };

export const MAX_TOASTS = 3;
export const DEFAULT_DURATION_MS = 6000;

/** Pure state transitions, so they can be tested without a browser. */
export function toastReducer(state: ToastItem[], action: ToastAction): ToastItem[] {
  if (action.type === "dismiss") return state.filter((t) => t.id !== action.id);
  const without = state.filter((t) => t.id !== action.toast.id);
  return [...without, action.toast].slice(-MAX_TOASTS);
}

type Push = (toast: Omit<ToastItem, "id"> & { id?: string }) => string;
const ToastContext = createContext<{ push: Push; dismiss: (id: string) => void } | null>(null);

let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
    dispatch({ type: "dismiss", id });
  }, []);
  const push = useCallback<Push>(
    (toast) => {
      const id = toast.id ?? `toast-${++counter}`;
      dispatch({ type: "add", toast: { ...toast, id } });
      const old = timers.current.get(id);
      if (old) clearTimeout(old);
      const duration = toast.duration ?? (toast.tone === "danger" ? 0 : DEFAULT_DURATION_MS);
      if (duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), duration));
      return id;
    },
    [dismiss],
  );
  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);
  const value = useMemo(() => ({ push, dismiss }), [push, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

/** Short confirmations and non-blocking errors. Never for something the person must act on. */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast needs a ToastProvider above it");
  return ctx;
}

const ICON = {
  info: [Info, "text-brand"],
  ok: [CheckCircle2, "text-ok"],
  warn: [AlertTriangle, "text-warn"],
  danger: [OctagonAlert, "text-danger"],
} as const;

function ToastViewport({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  return (
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end">
      {toasts.map((t) => {
        const [Icon, color] = ICON[t.tone];
        return (
          <div
            key={t.id}
            role={t.tone === "danger" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink shadow-lg animate-in"
          >
            <Icon className={cx("mt-0.5 size-4 shrink-0", color)} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t.title}</p>
              {t.body && <p className="mt-0.5 text-ink-2">{t.body}</p>}
            </div>
            <button type="button" onClick={() => onDismiss(t.id)} aria-label="Close notification" className="-m-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink">
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
