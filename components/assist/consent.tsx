"use client";

import { useState } from "react";
import { AlertTriangle, Camera, CheckCircle2, EyeOff, Headset, ImageIcon, Lock, Mic, MonitorSmartphone, ThumbsDown, ThumbsUp } from "lucide-react";
import type { CustomerView } from "@/lib/session/projections";
import type { MediaErrorDescription } from "@/lib/client/media-errors";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Textarea } from "@/components/ui/field";

export const NOTICE_VERSION = "privacy-notice@3";

export function ConsentScreen({ view, onAccept, onDecline }: { view: CustomerView; onAccept: () => void; onDecline: () => void }) {
  const retained = view.evidenceMode === "retained_evidence";
  const [notice, setNotice] = useState(false);
  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-ink">
      <BrandBar view={view} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8 pt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Show us the problem</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          Talk to our visual assistant and point your phone camera at the issue. It&apos;s quicker than describing it — and a member of the team can
          join at any time.
        </p>
        <ul className="mt-6 space-y-4 text-[14px] leading-snug">
          <Item icon={<Camera className="size-5" />} title="Your camera and microphone are used during this session only">
            Nothing is installed. The session ends when you close it.
          </Item>
          <Item icon={<ImageIcon className="size-5" />} title="We don't record video">
            {retained
              ? "Only a few still images needed to solve the problem are saved to your case, under our retention policy."
              : "Still images are used during the session only and are not kept afterwards."}
          </Item>
          <Item icon={<Headset className="size-5" />} title="A person can join whenever you want">
            Tap “Human help” or just ask. They&apos;ll see what&apos;s already been done.
          </Item>
          <Item icon={<EyeOff className="size-5" />} title="Please keep people, ID and bank cards out of view">
            Point the camera only at the equipment or problem.
          </Item>
        </ul>
        <div className="mt-auto pt-8">
          <Button variant="brand" brandColor={view.brandColor} size="lg" block onClick={onAccept} className="h-12 rounded-lg font-semibold">
            Agree and continue
          </Button>
          <Button variant="ghost" size="lg" block onClick={onDecline} className="mt-2 rounded-lg">
            No thanks
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
            <Lock className="size-3" aria-hidden /> Secure session {view.reference} ·{" "}
            <button type="button" data-testid="privacy-open" className="underline" onClick={() => setNotice(!notice)}>
              Privacy notice
            </button>
          </p>
          {notice && <PrivacyNotice view={view} />}
        </div>
      </main>
    </div>
  );
}

export function PermissionScreen({
  view,
  issue,
  busy,
  onEnable,
  onDemo,
  onVoiceOnly,
}: {
  view: CustomerView;
  issue?: MediaErrorDescription;
  busy: boolean;
  onEnable: () => void;
  onDemo?: () => void;
  onVoiceOnly: () => void;
}) {
  const blocked = issue && !issue.canRetry;
  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-ink">
      <BrandBar view={view} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8 pt-6">
        <div className="flex gap-3 text-brand" aria-hidden>
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-soft">
            <Camera className="size-6" />
          </span>
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-soft">
            <Mic className="size-6" />
          </span>
        </div>
        {issue ? (
          <>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight" data-testid="media-issue-title">
              {issue.title}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{issue.body}</p>
            {issue.steps.length > 0 && (
              <ol className="mt-4 space-y-2 rounded-lg border border-line bg-surface-2 p-4 text-[14px] text-ink-2" aria-label="How to allow it">
                {issue.steps.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-ink ring-1 ring-line-strong" aria-hidden>
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight">Turn on your camera and microphone</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
              Your browser will ask for permission. We use the back camera so you can point it at the problem.
            </p>
          </>
        )}
        <div className="mt-auto space-y-2 pt-8">
          {blocked ? (
            <Button variant="brand" brandColor={view.brandColor} size="lg" block onClick={onVoiceOnly} className="h-12 rounded-lg font-semibold">
              Continue with voice only
            </Button>
          ) : (
            <Button variant="brand" brandColor={view.brandColor} size="lg" block loading={busy} onClick={onEnable} className="h-12 rounded-lg font-semibold">
              {busy ? "Starting camera…" : issue ? "Try again" : "Turn on camera"}
            </Button>
          )}
          {onDemo && (
            <Button variant="secondary" size="lg" block onClick={onDemo} className="rounded-lg" icon={<MonitorSmartphone className="size-4" aria-hidden />}>
              Use demo camera (test session)
            </Button>
          )}
          {!blocked && (
            <Button variant="ghost" size="lg" block onClick={onVoiceOnly} className="rounded-lg">
              Continue with voice only
            </Button>
          )}
          {blocked && issue?.kind === "insecure" && (
            <Callout tone="warn" className="mt-2">
              Voice needs the microphone, which also needs a secure link. You can still type.
            </Callout>
          )}
        </div>
      </main>
    </div>
  );
}

export function EndedScreen({ view, onRate }: { view: CustomerView; onRate?: (score: "up" | "down", comment?: string) => Promise<boolean> }) {
  const failed = view.status === "failed";
  const resolved = !failed && view.transcript.length > 0;
  const byTeam = view.endedBy === "team";
  const title = failed ? "We couldn’t continue this session" : byTeam ? "The team has ended this session" : "Session ended";
  const body = failed
    ? `Sorry about that. Nothing you showed has been lost. If you still need help, contact ${view.brandName} and quote the reference below.`
    : byTeam
      ? `Thanks for showing us. ${view.humanName ? `${view.humanName} has` : "The team has"} added everything from this session to your case.`
      : resolved
        ? "Thanks for showing us. Everything from this session has been added to your case."
        : "Thanks — you can close this page.";
  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-ink">
      <BrandBar view={view} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
        <span className={`flex size-14 items-center justify-center rounded-full ${failed ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok"}`} aria-hidden>
          {failed ? <AlertTriangle className="size-7" /> : <CheckCircle2 className="size-7" />}
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight" data-testid="ended-title">
          {title}
        </h1>
        <p className="mt-2 text-[15px] text-ink-2">{body}</p>
        <p className="mt-6 rounded-md bg-surface-2 px-3 py-2 text-sm text-ink-2">
          Reference <span className="font-semibold text-ink">{view.reference}</span>
        </p>
        <p className="mt-2 text-xs text-muted">Quote this if you contact {view.brandName} again — you won&apos;t need to start over.</p>
        {onRate && !failed && <Rating rated={view.rated} onRate={onRate} />}
      </main>
    </div>
  );
}

function BrandBar({ view }: { view: CustomerView }) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-line px-5">
      <span className="flex items-center gap-2 text-[15px] font-semibold">
        <span className="size-6 rounded-md" style={{ background: view.brandColor }} aria-hidden />
        {view.brandName}
      </span>
      <span className="text-xs text-muted">Visual support</span>
    </header>
  );
}

function Item({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-2" aria-hidden>
        {icon}
      </span>
      <span>
        <span className="block font-medium text-ink">{title}</span>
        <span className="mt-0.5 block text-ink-2">{children}</span>
      </span>
    </li>
  );
}

function Rating({ rated, onRate }: { rated: boolean; onRate: (score: "up" | "down", comment?: string) => Promise<boolean> }) {
  const [score, setScore] = useState<"up" | "down">();
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">(rated ? "done" : "idle");
  if (state === "done")
    return (
      <p className="mt-8 text-sm font-medium text-ok" role="status" data-testid="rating-thanks">
        Thank you for your feedback.
      </p>
    );
  async function submit(s: "up" | "down", text?: string) {
    setState("sending");
    const ok = await onRate(s, text?.trim() || undefined);
    setState(ok ? "done" : "idle");
  }
  return (
    <section className="mt-8 w-full rounded-xl border border-line p-4" aria-labelledby="rating-title" data-testid="rating">
      <h2 id="rating-title" className="text-[15px] font-semibold">
        Did this help?
      </h2>
      <div className="mt-3 flex justify-center gap-3">
        {(["up", "down"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => (s === "up" ? submit("up") : setScore("down"))}
            disabled={state === "sending"}
            aria-pressed={score === s}
            className={`flex h-12 min-w-28 items-center justify-center gap-2 rounded-lg border text-sm font-medium ${score === s ? "border-brand bg-brand-soft" : "border-line-strong"}`}
            data-testid={`rate-${s}`}
          >
            {s === "up" ? <ThumbsUp className="size-5" aria-hidden /> : <ThumbsDown className="size-5" aria-hidden />}
            {s === "up" ? "Yes" : "No"}
          </button>
        ))}
      </div>
      {score === "down" && (
        <div className="mt-3 text-left">
          <label htmlFor="rating-comment" className="block text-sm text-ink-2">
            What went wrong? <span className="text-muted">(optional)</span>
          </label>
          <Textarea id="rating-comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={3} className="mt-1" data-testid="rating-comment" />
          <Button variant="navy" size="lg" block loading={state === "sending"} onClick={() => submit("down", comment)} className="mt-2" data-testid="rating-send">
            Send
          </Button>
        </div>
      )}
    </section>
  );
}

/**
 * The full privacy notice for the customer (docs/legal/PRIVACY-NOTICE.md is
 * the master text; keep them in step and bump NOTICE_VERSION on a change).
 */
export function PrivacyNotice({ view }: { view: CustomerView }) {
  const brand = view.brandName;
  const days = view.retention;
  const retained = view.evidenceMode === "retained_evidence";
  return (
    <section data-testid="privacy-notice" aria-label="Privacy notice" className="mt-4 max-h-80 space-y-2.5 overflow-y-auto rounded-lg border border-line bg-surface-2 p-4 text-[13px] leading-relaxed text-ink-2">
      <h2 className="text-sm font-semibold text-ink">Privacy notice</h2>
      <p>
        <strong>Who is responsible.</strong> {brand} is responsible for your information (the controller). Absolute Intelligence UK Ltd runs this visual support
        service for {brand} and only uses your information on {brand}&apos;s instructions (the processor).
      </p>
      <p>
        <strong>What we use.</strong> Your camera pictures and microphone during the session, what you say and type, the still pictures needed for each step, what
        the assistant read in them, the steps taken and the session reference. We don&apos;t record video and we don&apos;t use your information for marketing.
      </p>
      <p>
        <strong>Why.</strong> To help with the problem you contacted {brand} about, to hand over to a member of the team when needed, to keep a record of the
        help given, and to check and improve the quality of the service. The legal basis is {brand}&apos;s legitimate interest in supporting its customers and,
        where you are a customer, providing the service under your contract.
      </p>
      <p>
        <strong>Who else sees it.</strong> {brand}&apos;s support team; Anthropic (the AI that reads the pictures and words); ElevenLabs (the assistant&apos;s
        voice); and our hosting, database and text message providers. Some are in the United States; transfers are protected by the UK International Data
        Transfer Addendum or the UK–US data bridge. None of them may use your information for their own purposes.
      </p>
      <p>
        <strong>How long.</strong>{" "}
        {retained
          ? `Still pictures are kept for ${days?.evidenceDays ?? 30} days and the conversation transcript for ${days?.transcriptDays ?? 90} days, then deleted.`
          : `Pictures are used during the session only and not kept. The conversation transcript is kept for ${days?.transcriptDays ?? 90} days, then deleted.`}{" "}
        A short record that the session took place is kept for audit.
      </p>
      <p>
        <strong>Your choices and rights.</strong> You can say no, use voice only, ask for a person, or end the session at any time. You can ask {brand} for a copy
        of your information, to correct or delete it, or object to its use{view.supportLine ? ` (call ${view.supportLine})` : ""}. Quote your reference {view.reference}.
        You can also complain to the Information Commissioner&apos;s Office (ico.org.uk).
      </p>
    </section>
  );
}
