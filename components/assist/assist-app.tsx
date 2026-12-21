"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Captions,
  FlaskConical,
  Headset,
  Info,
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  ScanLine,
  Send,
  SwitchCamera,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AssistantAvatar } from "./assistant-avatar";
import type { CustomerView } from "@/lib/session/projections";
import { useCustomerStream } from "@/lib/client/use-transport";
import { captureFrame, isBlackFrame, isSourceReady, MotionMeter, type FrameSource } from "@/lib/client/frame-capture";
import { readRecogniserEnv, useListener, useRecorderListener, useSpeaker, type RecorderPhase, type TranscribeFn } from "@/lib/client/speech";
import { chooseRecogniser, type RecogniserKind } from "@/lib/client/voice-activity";
import { formatDuration } from "@/lib/format";
import { useNow } from "@/lib/client/use-now";
import { cx } from "@/components/ui/primitives";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useLiveCall } from "@/lib/client/live-call";
import { CameraStage, RemoteAudio, useCamera } from "./camera";
import { ConsentScreen, EndedScreen, NOTICE_VERSION, PermissionScreen } from "./consent";

type Phase = "consent" | "permissions" | "live";
type CaptureState = { state: "idle" } | { state: "framing" } | { state: "steady"; progress: number } | { state: "sending" } | { state: "error"; message: string };
type Quality = "good" | "fair" | "poor" | "lost";

const STEADY_MS = 1200;
const SETTLE_MS = 1500;
const MAX_WAIT_MS = 9000;
/** A camera that shows only black for this long is given up on (the AI continues by description). */
const BLACK_GIVE_UP_MS = 8000;
/** Offline for this long: a full sheet tells the customer what is happening and that nothing is lost. */
const RECONNECT_SHEET_MS = 8000;

export function AssistApp({ token, initial, serverNow }: { token: string; initial: CustomerView; serverNow: number }) {
  const { data: view, status: streamStatus, transport } = useCustomerStream(token, initial);
  const [phase, setPhase] = useState<Phase>(initial.customerState === "consent" ? "consent" : "live");
  const cam = useCamera();
  /** Microphone-only stream for a voice call with the agent while the camera is off. */
  const [voiceStream, setVoiceStream] = useState<MediaStream | null>(null);
  const [busy, setBusy] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string>();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [capture, setCapture] = useState<CaptureState>({ state: "idle" });
  const [uploadRtt, setUploadRtt] = useState<number>();
  const sourceRef = useRef<FrameSource | null>(null);
  const meterRef = useRef<MotionMeter | null>(null);
  const capturedFor = useRef<string | null>(null);

  const ended = view.status === "completed" || view.status === "failed";
  const send = useCallback(
    async (command: Record<string, unknown>) => {
      if (!transport) return false;
      const r = await transport.customerCommand(token, command);
      if (!r.ok && r.error) setNotice(r.error);
      return r.ok;
    },
    [token, transport],
  );

  /** Tells the session record what this device did (once per kind and detail), so failures can be diagnosed. */
  const reported = useRef(new Set<string>());
  const report = useCallback(
    (kind: string, detail?: string) => {
      const key = `${kind}|${detail ?? ""}`;
      if (reported.current.has(key) || !transport) return;
      reported.current.add(key);
      void transport.customerCommand(token, { type: "client.report", kind, ...(detail ? { detail: detail.slice(0, 300) } : {}) }).catch(() => undefined);
    },
    [token, transport],
  );

  /** Mutes the microphone for the assistant and the live call alike (same track). */
  const toggleMic = () => {
    cam.toggleMic();
    void send({ type: "media.update", media: { microphone: !cam.micOn } });
  };

  // --- Voice ----------------------------------------------------------------
  const speaker = useSpeaker(soundOn && phase === "live" && !ended, (outcome, why) =>
    report(outcome === "played" ? "voice_played" : outcome === "blocked" ? "voice_blocked" : "voice_failed", outcome === "browser" ? "voice service off" : why),
  );
  useEffect(() => {
    if (phase === "live") report("device", typeof navigator === "undefined" ? undefined : navigator.userAgent);
  }, [phase, report]);
  // The first tap anywhere unlocks audio for the rest of the session (iOS and Android refuse sound before a tap).
  const unlockVoice = speaker.unlock;
  useEffect(() => {
    const once = () => unlockVoice();
    window.addEventListener("pointerdown", once, { once: true });
    return () => window.removeEventListener("pointerdown", once);
  }, [unlockVoice]);
  const demoPlay = useAutoplay();
  const lastSpoken = useRef<string | null>(initial.transcript.at(-1)?.id ?? null);
  useEffect(() => {
    if (phase !== "live") return;
    const idx = view.transcript.findIndex((t) => t.id === lastSpoken.current);
    // In a played demo the pretend customer speaks too (its own voice), so the viewer hears both sides.
    const fresh = view.transcript.slice(idx + 1).filter((t) => t.speaker === "ai" || t.speaker === "human_agent" || (demoPlay && t.speaker === "customer"));
    if (view.transcript.length) lastSpoken.current = view.transcript.at(-1)!.id;
    for (const t of fresh) speaker.speak({ text: t.text, speaker: t.speaker, speakerName: t.speakerName });
  }, [view.transcript, phase, speaker, demoPlay]);

  const onFinal = useCallback(
    (text: string, confidence: number) => {
      void send({ type: "customer.utterance", text, confidence });
    },
    [send],
  );
  // Which recogniser: browser Web Speech, or recorded turns transcribed on the
  // server where it is configured and Web Speech is missing or unreliable
  // (iOS, Safari) or fails. The scripted demo walkthrough keeps Web Speech.
  const [serverStt, setServerStt] = useState<boolean>();
  useEffect(() => {
    if (!transport) return;
    let live = true;
    transport
      .capabilities()
      .then((c) => live && setServerStt(c.speechToText))
      .catch(() => live && setServerStt(false));
    return () => {
      live = false;
    };
  }, [transport]);
  const [webSpeechFailed, setWebSpeechFailed] = useState(false);
  const autoplay = useAutoplay();
  const recogniser: RecogniserKind | "pending" = serverStt === undefined ? "pending" : chooseRecogniser(readRecogniserEnv(serverStt && !autoplay, webSpeechFailed));
  const canListen = phase === "live" && !ended && cam.micOn && !cam.micBlocked && !speaker.speaking;
  // No microphone: open the keyboard so the customer is never stuck.
  useEffect(() => {
    if (cam.micBlocked) setTyping(true);
  }, [cam.micBlocked]);
  const listener = useListener({ active: canListen && recogniser === "browser", onFinal });
  if (listener.failed && !webSpeechFailed) setWebSpeechFailed(true);
  const transcribe = useCallback<TranscribeFn>(
    async (clip) => (transport ? transport.transcribe(token, clip) : { ok: false, status: 0, error: "Not connected" }),
    [token, transport],
  );
  const recorder = useRecorderListener({ active: canListen && recogniser === "server", stream: cam.stream ?? voiceStream, transcribe });
  const voiceInput = recogniser === "server" || (recogniser === "browser" && listener.supported);

  // --- Session start -------------------------------------------------------
  async function startWith(mode: "camera" | "demo" | "voice") {
    speaker.unlock(); // still inside the tap, so the phone lets the assistant speak later
    setBusy(true);
    let camera = false;
    if (mode === "camera") camera = await cam.start("environment");
    else if (mode === "demo") {
      cam.useDemo();
      camera = true;
    }
    setBusy(false);
    if (mode === "camera" && !camera) return;
    await send({ type: "media.update", media: { camera, microphone: true } });
    if (view.customerState === "consent") await send({ type: "customer.consent", accepted: true, noticeVersion: NOTICE_VERSION });
    setPhase("live");
  }

  // --- Demo walkthrough: accept the notice and use the demo camera ---------
  // The demo stage opens this page with ?autoplay=1. Everything after this
  // (the conversation, the agent) is driven through the normal commands.
  const startRef = useRef(startWith);
  startRef.current = startWith;
  useEffect(() => {
    if (!autoplay || ended) return;
    if (phase === "consent") {
      const t = setTimeout(() => setPhase("permissions"), 2500);
      return () => clearTimeout(t);
    }
    if (phase === "permissions") {
      const t = setTimeout(() => void startRef.current("demo"), 1500);
      return () => clearTimeout(t);
    }
  }, [autoplay, phase, ended]);

  // Tell the demo stage when the assistant is speaking, so the walkthrough
  // waits for the end of a sentence before the next scripted move.
  useEffect(() => {
    if (!autoplay || window.parent === window) return;
    window.parent.postMessage({ type: "va-speaking", speaking: speaker.speaking }, window.location.origin);
  }, [autoplay, speaker.speaking]);

  // --- Media gateway: stability-gated evidence capture ---------------------
  const req = view.evidenceRequest;
  const turnCameraOff = cam.turnOff;
  /** The camera only ever gives a black picture: carry on by description instead of failing three times. */
  const onBlackCamera = useCallback(() => {
    setNotice("We can't get a picture from your camera, so let's carry on without it. Just tell me what you see.");
    turnCameraOff();
    void send({ type: "media.update", media: { camera: false } });
  }, [turnCameraOff, send]);
  const doCapture = useCallback(
    async (manual: boolean) => {
      const src = sourceRef.current;
      if (!req || !isSourceReady(src) || capturedFor.current === req.id) return;
      if (cam.mode === "camera" && isBlackFrame(src)) {
        setCapture({ state: "error", message: "Your camera is showing a black picture. Check nothing is covering the camera." });
        return;
      }
      capturedFor.current = req.id;
      const frame = captureFrame(src);
      if (!frame) return;
      setCapture({ state: "sending" });
      const trigger = manual ? "customer_capture" : req.requestedBy === "human" ? "human_request" : req.reason === "initial" ? "workflow_checkpoint" : "uncertainty_confirmation";
      const started = performance.now();
      if (!transport) return;
      const r = await transport.uploadFrame(token, { ...frame, trigger, evidenceRequestId: req.id });
      setUploadRtt(performance.now() - started);
      if (!r.ok) {
        capturedFor.current = null;
        setCapture({ state: "error", message: "That didn't send — trying again" });
      } else setCapture({ state: "idle" });
    },
    [req, token, transport, cam.mode],
  );

  useEffect(() => {
    if (!req || cam.mode === "none" || phase !== "live") {
      setCapture({ state: "idle" });
      return;
    }
    if (capturedFor.current === req.id) return;
    meterRef.current ??= new MotionMeter();
    meterRef.current.reset();
    const started = Date.now();
    let stable = 0;
    let blackFor = 0;
    const timer = setInterval(() => {
      const src = sourceRef.current;
      if (!isSourceReady(src) || capturedFor.current === req.id) return;
      // A black picture is perfectly "steady", but useless: never send it.
      if (cam.mode === "camera" && isBlackFrame(src)) {
        blackFor += 200;
        if (blackFor === 1000) {
          report("camera_black", `${(src as HTMLVideoElement).videoWidth}x${(src as HTMLVideoElement).videoHeight}`);
          void (src as HTMLVideoElement).play?.().catch(() => undefined);
        }
        setCapture({ state: "error", message: "Your camera is showing a black picture. Check nothing is covering the camera." });
        if (blackFor >= BLACK_GIVE_UP_MS) {
          clearInterval(timer);
          onBlackCamera();
        }
        return;
      }
      if (blackFor > 0) report("camera_recovered");
      blackFor = 0;
      const diff = meterRef.current!.sample(src);
      const elapsed = Date.now() - started;
      if (elapsed < SETTLE_MS) {
        setCapture({ state: "framing" });
        return;
      }
      stable = diff !== null && diff < 7 ? stable + 200 : Math.max(0, stable - 400);
      setCapture({ state: "steady", progress: Math.min(1, stable / STEADY_MS) });
      if (stable >= STEADY_MS || elapsed > MAX_WAIT_MS) {
        clearInterval(timer);
        void doCapture(false);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [req, cam.mode, phase, doCapture, report, onBlackCamera]);

  // --- Live video with the human agent (WebRTC) -----------------------------
  // Runs only while an agent is with the customer, after consent, camera on.
  // The demo camera is a canvas, so its captured stream is sent instead.
  const [demoStream, setDemoStream] = useState<MediaStream | null>(null);
  useEffect(() => () => demoStream?.getTracks().forEach((t) => t.stop()), [demoStream]);
  // Camera off: the call with the agent is a voice call, on a microphone-only stream.
  const wantVoiceCall = view.liveVideo && phase === "live" && cam.mode === "none" && !ended;
  useEffect(() => {
    if (!wantVoiceCall || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    void navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        setVoiceStream(s);
      })
      .catch((e: Error) => report("call_failed", `microphone: ${e.name}`));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      setVoiceStream(null);
    };
  }, [wantVoiceCall, report]);
  const call = useLiveCall({
    role: "customer",
    sessionId: view.sessionId,
    keyId: token,
    transport,
    eligible: view.liveVideo && phase === "live" && !ended && (cam.mode !== "none" || Boolean(voiceStream)),
    localStream: cam.mode === "camera" ? cam.stream : cam.mode === "demo" ? demoStream : voiceStream,
  });
  const callLive = call.state.phase === "live";
  const callPhase = call.state.phase;
  const callReason = call.state.reason;
  useEffect(() => {
    if (callPhase === "connecting") report("call_connecting");
    else if (callPhase === "live") report("call_live", cam.mode === "none" ? "voice only" : "video and voice");
    else if (callPhase === "fallback") report("call_failed", callReason);
  }, [callPhase, callReason, report, cam.mode]);

  // --- Low-rate preview relay while a human is present ---------------------
  // Fallback for live video: paused while the WebRTC call is live.
  useEffect(() => {
    if (!view.previewRequested || callLive || cam.mode === "none" || ended || phase !== "live") return;
    const timer = setInterval(() => {
      const src = sourceRef.current;
      if (!isSourceReady(src)) return;
      const f = captureFrame(src, 360, 0.5);
      if (f) void transport?.uploadPreview(token, f.dataUrl);
    }, 1000);
    return () => clearInterval(timer);
  }, [view.previewRequested, callLive, cam.mode, ended, phase, token, transport]);

  // --- Connection quality ---------------------------------------------------
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  useEffect(() => {
    if (streamStatus === "open") setOfflineSince(null);
    else setOfflineSince((s) => s ?? Date.now());
  }, [streamStatus]);
  const quality: Quality = offlineSince ? "lost" : uploadRtt === undefined || uploadRtt < 1200 ? "good" : uploadRtt < 3000 ? "fair" : "poor";
  const reportedQuality = useRef<Quality>("good");
  useEffect(() => {
    if (phase !== "live" || ended || quality === reportedQuality.current || quality === "lost") return;
    reportedQuality.current = quality;
    void send({ type: "media.update", media: { quality } });
  }, [quality, phase, ended, send]);

  // --- Timer -----------------------------------------------------------------
  const now = useNow(serverNow);
  const startedAt = view.transcript[0] ? Date.parse(view.transcript[0].timestamp) : now;

  const onSource = useCallback((el: FrameSource | null) => {
    sourceRef.current = el;
    if (el instanceof HTMLCanvasElement) setDemoStream(typeof el.captureStream === "function" ? el.captureStream(15) : null);
    else if (!el) setDemoStream(null);
  }, []);

  // --- Render ----------------------------------------------------------------
  if (ended) return <EndedScreen view={view} onRate={(score, comment) => send({ type: "customer.rating", score, comment })} />;
  if (phase === "consent")
    return (
      <ConsentScreen
        view={view}
        onAccept={() => setPhase("permissions")}
        onDecline={() => void send({ type: "customer.consent", accepted: false, noticeVersion: NOTICE_VERSION })}
      />
    );
  if (phase === "permissions" || (phase === "live" && cam.mode === "none" && view.customerState === "consent"))
    return (
      <PermissionScreen
        view={view}
        issue={cam.issue}
        busy={busy}
        onEnable={() => void startWith("camera")}
        onDemo={view.scenario ? () => void startWith("demo") : undefined}
        onVoiceOnly={() => void startWith("voice")}
      />
    );

  const s = view.customerState;
  const human = view.ownerType === "human" || s === "human_connected";
  const speakerName = view.instruction.from === "human" ? view.humanName ?? "Support" : view.instruction.from === "ai" ? view.agentName : `${view.brandName} support`;
  const lastUser = [...view.transcript].reverse().find((t) => t.speaker === "customer");
  const helpDisabled = s === "escalating" || human;
  const quickReplies =
    s === "guidance"
      ? ["Done", "Not yet", "I can't do that"]
      : s === "conversation" && !lastUser
        ? ["My broadband isn't working", "The internet light is off"]
        : s === "conversation"
          ? ["Yes", "No"]
          : [];

  return (
    <div className="va-stage relative flex h-[100dvh] flex-col overflow-hidden bg-[#06090f] text-white">
      {/* Camera */}
      <div className="absolute inset-0">
        <CameraStage mode={cam.mode} stream={cam.stream} facing={cam.facing} scene={view.demoScene} onSource={onSource} />
        {cam.mode === "none" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center text-white/75">
            <AssistantAvatar who={human ? "human" : "ai"} name={human ? (view.humanName ?? "Support") : view.agentName} color={view.brandColor} speaking={speaker.speaking} size={132} />
            <p className="text-base font-semibold text-white">{human ? (view.humanName ?? "Support team") : view.agentName}</p>
            <p className="max-w-xs text-sm">
              {human ? "A person from the team is with you." : "Your camera is off. That's fine: I'll ask you what you can see and guide you step by step."}
            </p>
            <button type="button" onClick={() => void cam.start("environment").then((ok) => ok && send({ type: "media.update", media: { camera: true } }))} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink">
              Turn camera on
            </button>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/85 to-transparent" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="size-5 rounded" style={{ background: view.brandColor }} aria-hidden />
          {view.brandName}
          <span className="flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-[11px] font-medium">
            <span className="size-1.5 rounded-full bg-[#3bd16f] va-pulse" aria-hidden /> Live
            <span className="tabular text-white/70">{formatDuration((now - startedAt) / 1000)}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {view.scenario && (
            <span className="flex items-center gap-1 rounded-full border border-dashed border-white/30 px-2 py-0.5 text-[10px] text-white/70" title="Demo session: AI responses are simulated">
              <FlaskConical className="size-3" aria-hidden /> Demo
            </span>
          )}
          <QualityIndicator quality={quality} />
          <IconButton variant="onDark" size="sm" onClick={() => setSoundOn((v) => !v)} label={soundOn ? "Turn assistant voice off" : "Turn assistant voice on"} aria-pressed={!soundOn}>
            {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </IconButton>
          <IconButton variant="onDark" size="sm" onClick={() => setShowTranscript(true)} label="Show transcript">
            <Captions className="size-4" />
          </IconButton>
        </div>
      </header>

      {/* Instruction (one primary instruction at a time) */}
      <div className="relative z-10 mx-3 mt-3" aria-live="polite">
        <div className="rounded-2xl bg-white/95 px-4 py-3 text-ink shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {view.instruction.from === "human" ? (
              <AssistantAvatar who="human" name={view.humanName ?? "Support"} color={view.brandColor} speaking={speaker.speaking} size={22} />
            ) : view.instruction.from === "system" ? (
              <Info className="size-3.5" aria-hidden />
            ) : (
              <AssistantAvatar who="ai" name={view.agentName} color={view.brandColor} speaking={speaker.speaking} size={22} />
            )}
            {speakerName}
            {view.instruction.from === "ai" && <span className="font-normal normal-case tracking-normal">· virtual assistant</span>}
            {speaker.speaking && <SpeakingBars />}
          </div>
          <p className="mt-1 text-[17px] font-medium leading-snug">{view.instruction.text}</p>
        </div>
        {view.seen && !human && now - Date.parse(view.seen.at) < 60_000 && (
          <p data-testid="ai-seen" className="mt-2 inline-flex max-w-full items-start gap-1.5 rounded-2xl bg-black/60 px-3 py-1.5 text-[12px] font-medium backdrop-blur">
            <CheckCircle2 className="mt-px size-3.5 shrink-0 text-[#3bd16f]" aria-hidden />
            <span className="line-clamp-2">I saw: {view.seen.items.join(" · ")}</span>
          </p>
        )}
        {callLive ? (
          <div className="mt-2 flex items-center gap-2">
            <p role="status" className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px]">
              <span className="size-1.5 rounded-full bg-[#e5484d] va-pulse" aria-hidden />{" "}
              {cam.mode === "none" ? `On a call with ${view.humanName ?? "the support team"}: just talk` : "Agent can see your camera"}
              <span className="text-white/60">· not recorded</span>
            </p>
            {cam.mode === "camera" && (
              <button
                type="button"
                onClick={toggleMic}
                aria-pressed={!cam.micOn}
                aria-label={cam.micOn ? "Mute your microphone" : "Unmute your microphone"}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-black/55 px-2.5 text-[11px] font-medium hover:bg-black/70"
              >
                {cam.micOn ? <Mic className="size-3" aria-hidden /> : <MicOff className="size-3" aria-hidden />}
                {cam.micOn ? "Mute" : "Unmute"}
              </button>
            )}
          </div>
        ) : (
          view.previewRequested &&
          cam.mode !== "none" && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px]">
              <span className="size-1.5 rounded-full bg-[#e5484d]" aria-hidden /> Your camera is visible to {view.humanName ?? "the support team"}
            </p>
          )
        )}
        {call.remoteStream && <RemoteAudio stream={call.remoteStream} />}
      </div>

      {/* Centre overlays */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6">
        <CentreOverlay view={view} capture={capture} cameraOn={cam.mode !== "none"} onCaptureNow={() => void doCapture(true)} />
      </div>

      {/* Bottom: speech + controls */}
      <div className="relative z-10 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {soundOn && speaker.voiceState === "blocked" && (
          <button type="button" onClick={speaker.enableSound} className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-ink">
            <Volume2 className="size-4" aria-hidden /> Tap to hear the assistant
          </button>
        )}
        {notice && (
          <div role="status" className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-danger px-3 py-2 text-xs">
            {notice}
            <button type="button" onClick={() => setNotice(undefined)} aria-label="Dismiss">
              <X className="size-3.5" />
            </button>
          </div>
        )}
        {quality === "lost" && <div className="mb-2 rounded-lg bg-warn px-3 py-2 text-xs font-medium">Reconnecting… your session is safe.</div>}

        {(listener.interim || lastUser) && (
          <p className="mb-2 line-clamp-2 px-1 text-[13px] text-white/75">
            <span className="font-semibold text-white/90">You: </span>
            {listener.interim || lastUser?.text}
          </p>
        )}

        {quickReplies.length > 0 && (
          <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
            {quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void send({ type: "customer.utterance", text: q, confidence: 1 })}
                className="shrink-0 rounded-full border border-white/30 bg-white/10 px-3.5 py-2 text-[13px] font-medium backdrop-blur hover:bg-white/20"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {(typing || (!voiceInput && recogniser !== "pending")) && (
          <form
            className="mb-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setDraft("");
              void send({ type: "customer.utterance", text, confidence: 1 });
            }}
          >
            <label className="sr-only" htmlFor="say">
              Type a message
            </label>
            <input
              id="say"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={voiceInput ? "Type a message" : "Type here — voice input isn't available in this browser"}
              className="h-11 min-w-0 flex-1 rounded-full border border-white/25 bg-black/50 px-4 text-[15px] text-white placeholder:text-white/50"
              autoComplete="off"
            />
            <button type="submit" aria-label="Send" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink">
              <Send className="size-4" />
            </button>
          </form>
        )}

        {recogniser === "server" && recorder.error && cam.micOn && (
          <p role="status" className="mb-2 px-1 text-center text-[12px] text-white/80">
            {recorder.error}
          </p>
        )}

        <div className="mb-3 flex min-h-7 items-center justify-center gap-2 text-[12px] text-white/70" aria-live="polite">
          {recogniser === "browser" && listener.supported && cam.micOn && !speaker.speaking && (
            <>
              <span className="size-2 rounded-full bg-[#3bd16f] va-pulse" aria-hidden /> Listening — just speak
            </>
          )}
          {recogniser === "server" && cam.micOn && !speaker.speaking && <RecorderStatus phase={recorder.phase} handsFree={recorder.handsFree} onTalk={recorder.talk} />}
          {speaker.speaking && "Assistant is speaking…"}
          {!cam.micOn && !cam.micBlocked && "Microphone muted"}
          {cam.micBlocked && (
            <span className="inline-flex items-center gap-1.5" data-testid="mic-blocked">
              <MicOff className="size-3.5" aria-hidden /> Microphone blocked: type your replies
            </span>
          )}
          {voiceInput && (
            <button type="button" onClick={() => setTyping((v) => !v)} className="ml-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-white/80">
              <Keyboard className="size-3.5" aria-hidden /> {typing ? "Hide keyboard" : "Type instead"}
            </button>
          )}
        </div>

        <nav aria-label="Session controls" className="grid grid-cols-5 gap-1 rounded-2xl bg-black/55 p-2 backdrop-blur">
          <Control label={cam.micBlocked ? "Mic blocked" : cam.micOn ? "Mute" : "Unmute"} onClick={toggleMic} active={!cam.micOn} disabled={cam.micBlocked}>
            {cam.micOn && !cam.micBlocked ? <Mic className="size-5" /> : <MicOff className="size-5" />}
          </Control>
          <Control
            label={cam.mode === "none" ? "Camera on" : "Camera off"}
            onClick={async () => {
              if (cam.mode === "none") {
                const ok = await cam.start("environment");
                if (ok) void send({ type: "media.update", media: { camera: true } });
              } else {
                cam.turnOff();
                void send({ type: "media.update", media: { camera: false } });
              }
            }}
            active={cam.mode === "none"}
          >
            {cam.mode === "none" ? <CameraOff className="size-5" /> : <Camera className="size-5" />}
          </Control>
          <Control label="Flip camera" onClick={cam.flip} disabled={cam.mode !== "camera"}>
            <SwitchCamera className="size-5" />
          </Control>
          <Control label={human ? "Human joined" : s === "escalating" ? "Connecting…" : "Human help"} onClick={() => void send({ type: "customer.request_human" })} disabled={helpDisabled} highlight>
            <Headset className="size-5" />
          </Control>
          <Control label="End" onClick={() => setConfirmEnd(true)} danger>
            <PhoneOff className="size-5" />
          </Control>
        </nav>
      </div>

      {showTranscript && <TranscriptSheet view={view} onClose={() => setShowTranscript(false)} />}
      <Dialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        title="End this session?"
        description={s === "resolved" ? "Glad that's sorted." : "If the problem isn't fixed, you can ask for a person instead."}
        tone="danger"
        dark
        footer={
          <>
            <Button
              variant="danger"
              size="lg"
              block
              onClick={() => {
                cam.turnOff();
                void send({ type: "session.end" });
              }}
            >
              End session
            </Button>
            {s !== "resolved" && !helpDisabled && (
              <Button
                variant="secondary"
                size="lg"
                block
                onClick={() => {
                  setConfirmEnd(false);
                  void send({ type: "customer.request_human" });
                }}
              >
                Talk to a person instead
              </Button>
            )}
            <Button variant="ghost" size="lg" block onClick={() => setConfirmEnd(false)}>
              Cancel
            </Button>
          </>
        }
      />
      {offlineSince !== null && now - offlineSince > RECONNECT_SHEET_MS && <ReconnectSheet reference={view.reference} since={offlineSince} now={now} />}
    </div>
  );
}

function CentreOverlay({ view, capture, cameraOn, onCaptureNow }: { view: CustomerView; capture: CaptureState; cameraOn: boolean; onCaptureNow: () => void }) {
  const s = view.customerState;
  const req = view.evidenceRequest;
  if (req && !cameraOn) {
    return (
      <Card>
        <p className="font-semibold">Your camera is off</p>
        <p className="mt-1 text-sm text-white/75">Turn it on to show this, or tap Human help.</p>
      </Card>
    );
  }
  if (req) {
    const label =
      capture.state === "sending" ? "Sending…" : capture.state === "steady" ? (capture.progress >= 1 ? "Got it" : "Hold steady…") : capture.state === "error" ? capture.message : req.prompt;
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="relative aspect-[4/3] w-[82%] max-w-sm">
          {["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl"].map((c) => (
            <span key={c} className={cx("absolute size-10 border-white/90", c)} aria-hidden />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[14px] font-medium backdrop-blur" role="status">
          {capture.state === "steady" && <ProgressRing value={capture.progress} />}
          {label}
        </div>
        {(s === "need_closer_view" || s === "need_another_angle") && (
          <p className="mt-2 rounded-full bg-warn/90 px-3 py-1 text-xs font-semibold">{s === "need_closer_view" ? "Closer view needed" : "Try another angle"}</p>
        )}
        {capture.state !== "sending" && (
          <button type="button" onClick={onCaptureNow} className="mt-3 rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/40 backdrop-blur hover:bg-black/75">
            Capture now
          </button>
        )}
      </div>
    );
  }
  if (s === "analysing") {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
        <div className="va-scan absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-white/15 to-transparent" aria-hidden />
        <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[14px] font-medium" role="status">
          <ScanLine className="size-4" aria-hidden /> Checking what I can see…
        </span>
      </div>
    );
  }
  if (s === "waiting_action") return <Chip>{view.instruction.text.includes("test") ? "Running a line test…" : "Updating your account…"}</Chip>;
  if (s === "escalating") {
    return (
      <Card>
        <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden />
        <p className="font-semibold">Connecting you to a person</p>
        <p className="mt-1 text-sm text-white/75">They&apos;ll see everything you&apos;ve shown so far — no need to repeat anything. Please stay on the line.</p>
      </Card>
    );
  }
  if (s === "human_connected" && view.humanName) return <Chip icon={<Headset className="size-4" />}>{view.humanName} is with you</Chip>;
  if (s === "resolved") {
    return (
      <Card>
        <CheckCircle2 className="mx-auto mb-2 size-10 text-[#3bd16f]" aria-hidden />
        <p className="text-lg font-semibold">All sorted</p>
        <p className="mt-1 text-sm text-white/75">You can end the session whenever you&apos;re ready.</p>
      </Card>
    );
  }
  return null;
}

/** Shown after a long outage: what is happening, that nothing is lost, and the reference in case the page must be reopened. */
function ReconnectSheet({ reference, since, now }: { reference: string; since: number; now: number }) {
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/70 p-3 backdrop-blur-sm sm:items-center sm:justify-center" role="alertdialog" aria-modal="true" aria-labelledby="reconnect-title" aria-describedby="reconnect-body" data-testid="reconnect-sheet">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-ink animate-in">
        <div className="flex items-center gap-3">
          <span className="size-8 shrink-0 animate-spin rounded-full border-2 border-line border-t-brand" aria-hidden />
          <h2 id="reconnect-title" className="text-lg font-semibold">
            Reconnecting…
          </h2>
        </div>
        <p id="reconnect-body" className="mt-2 text-sm text-ink-2">
          Your connection dropped {formatDuration((now - since) / 1000)} ago. Your session is safe: everything you have shown and said is kept, and we will carry on
          as soon as you are back online.
        </p>
        <ul className="mt-3 space-y-1 text-sm text-ink-2">
          <li>• Check Wi-Fi or mobile signal.</li>
          <li>• Keep this page open; it reconnects by itself.</li>
          <li>• If you have to reopen the link, quote reference <span className="font-semibold text-ink">{reference}</span>.</li>
        </ul>
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-black/65 px-5 py-5 text-center backdrop-blur" role="status">
      {children}
    </div>
  );
}

function Chip({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[14px] font-medium" role="status">
      {icon}
      {children}
    </span>
  );
}

function Control({
  label,
  onClick,
  children,
  disabled,
  danger,
  active,
  highlight,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
  highlight?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium disabled:opacity-45">
      <span
        className={cx(
          "flex size-12 items-center justify-center rounded-full",
          danger ? "bg-[#e5484d]" : active ? "bg-white text-ink" : highlight ? "bg-white/20 ring-1 ring-white/40" : "bg-white/12",
        )}
        aria-hidden
      >
        {children}
      </span>
      {label}
    </button>
  );
}

function QualityIndicator({ quality }: { quality: Quality }) {
  const bars = { good: 3, fair: 2, poor: 1, lost: 0 }[quality];
  const label = { good: "Good connection", fair: "Fair connection", poor: "Weak connection", lost: "Reconnecting" }[quality];
  return (
    <span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[10px]" title={label}>
      <span className="flex h-3 items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((b) => (
          <span key={b} className={cx("w-0.5 rounded-sm", b <= bars ? "bg-white" : "bg-white/30")} style={{ height: `${b * 4}px` }} />
        ))}
      </span>
      <span className="sr-only sm:not-sr-only">{label}</span>
    </span>
  );
}

/** Server speech-to-text state: listening, hearing a turn, or transcribing it. */
function RecorderStatus({ phase, handsFree, onTalk }: { phase: RecorderPhase; handsFree: boolean; onTalk: () => void }) {
  if (phase === "processing")
    return (
      <span className="inline-flex items-center gap-2">
        <span className="size-3 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden /> Processing…
      </span>
    );
  if (phase === "hearing")
    return (
      <>
        <span className="size-2 rounded-full bg-[#e5484d] va-pulse" aria-hidden /> {handsFree ? "Hearing you…" : "Recording…"}
        <button type="button" onClick={onTalk} className="ml-1 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-ink">
          <Send className="size-3.5" aria-hidden /> {handsFree ? "Done" : "Send"}
        </button>
      </>
    );
  if (phase === "listening" && !handsFree)
    return (
      <button type="button" onClick={onTalk} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-ink">
        <Mic className="size-3.5" aria-hidden /> Tap to talk
      </button>
    );
  if (phase === "listening")
    return (
      <>
        <span className="size-2 rounded-full bg-[#3bd16f] va-pulse" aria-hidden /> Listening — just speak
      </>
    );
  return <span>Starting microphone…</span>;
}

function SpeakingBars() {
  return (
    <span className="ml-auto flex h-3 items-end gap-0.5" aria-label="Speaking">
      {[0, 1, 2].map((i) => (
        <span key={i} className="va-pulse w-0.5 rounded-sm bg-current" style={{ height: `${6 + i * 3}px`, animationDelay: `${i * 0.2}s` }} />
      ))}
    </span>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r={r} stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" fill="none" />
      <circle cx="10" cy="10" r={r} stroke="#3bd16f" strokeWidth="2.5" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 10 10)" strokeLinecap="round" />
    </svg>
  );
}

function TranscriptSheet({ view, onClose }: { view: CustomerView; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-white text-ink" role="dialog" aria-modal="true" aria-labelledby="transcript-title">
      <div className="flex h-14 items-center justify-between border-b border-line px-4">
        <h2 id="transcript-title" className="font-semibold">
          Conversation
        </h2>
        <button type="button" onClick={onClose} aria-label="Close transcript" className="rounded-full p-2 hover:bg-surface-2">
          <X className="size-5" />
        </button>
      </div>
      <ol className="flex-1 space-y-3 overflow-y-auto p-4">
        {view.transcript.map((t) => (
          <li key={t.id} className={cx("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px]", t.speaker === "customer" ? "ml-auto bg-brand text-white" : t.speaker === "system" ? "mx-auto bg-surface-2 text-center text-xs text-muted" : "bg-surface-2")}>
            {t.speaker !== "customer" && t.speaker !== "system" && <div className="mb-0.5 text-[11px] font-semibold text-muted">{t.speakerName}</div>}
            {t.text}
          </li>
        ))}
      </ol>
    </div>
  );
}

const noSubscribe = () => () => {};
function useAutoplay(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("autoplay") === "1",
    () => false,
  );
}
