import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { cx } from "./cx";

export type CalloutTone = "info" | "ok" | "warn" | "danger";

const STYLE: Record<CalloutTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: { box: "border-brand/30 bg-brand-soft text-ink", icon: "text-brand-ink", Icon: Info },
  ok: { box: "border-ok/30 bg-ok-soft text-ink", icon: "text-ok", Icon: CheckCircle2 },
  warn: { box: "border-warn/30 bg-warn-soft text-ink", icon: "text-warn", Icon: AlertTriangle },
  danger: { box: "border-danger/30 bg-danger-soft text-ink", icon: "text-danger", Icon: OctagonAlert },
};

/** An inline message with an icon, an optional title and (optionally) an action. Danger is announced as an alert. */
export function Callout({ tone = "info", title, children, action, className }: { tone?: CalloutTone; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  const { box, icon, Icon } = STYLE[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-[13px]", box, className)}>
      <Icon className={cx("mt-0.5 size-4 shrink-0", icon)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title ? "mt-0.5" : undefined, "text-ink-2")}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
