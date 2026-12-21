/**
 * Plain-language explanations for camera and microphone failures, with the
 * steps to fix them in the browser the customer is actually using. Pure, so
 * the wording is tested; the hooks in components/assist/camera.tsx use it.
 */

export type MediaKind = "camera" | "microphone";
export type MediaErrorKind = "denied" | "missing" | "busy" | "insecure" | "unsupported" | "unknown";

export interface MediaErrorDescription {
  kind: MediaErrorKind;
  title: string;
  body: string;
  /** How to allow it again, for this browser. Empty when there is nothing to do. */
  steps: string[];
  /** Whether "Try again" can help. */
  canRetry: boolean;
}

export interface MediaErrorContext {
  userAgent: string;
  secure: boolean;
  wanted: MediaKind;
}

type Browser = "ios-safari" | "ios-other" | "android-chrome" | "android-other" | "desktop";

export function detectBrowser(ua: string): Browser {
  const ios = /iPhone|iPad|iPod/i.test(ua);
  if (ios) return /CriOS|FxiOS|EdgiOS/i.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/i.test(ua)) return /Chrome\//i.test(ua) && !/SamsungBrowser|Firefox/i.test(ua) ? "android-chrome" : "android-other";
  return "desktop";
}

function allowSteps(browser: Browser, what: MediaKind): string[] {
  const noun = what === "camera" ? "Camera" : "Microphone";
  switch (browser) {
    case "ios-safari":
      return [`Tap the “aA” button at the left of the address bar.`, `Choose Website Settings.`, `Set ${noun} to Allow, then come back here and tap Try again.`];
    case "ios-other":
      return [`Open your iPhone Settings and find this browser.`, `Allow the ${noun}.`, `Come back here and tap Try again.`];
    case "android-chrome":
      return [`Tap the lock icon (padlock) next to the address.`, `Tap Permissions.`, `Allow the ${noun}, then tap Try again.`];
    case "android-other":
      return [`Open this browser’s site settings for this page.`, `Allow the ${noun}.`, `Come back here and tap Try again.`];
    default:
      return [`Click the camera or lock icon in the address bar.`, `Allow the ${noun} for this site.`, `Then click Try again.`];
  }
}

export function describeMediaError(error: { name?: string } | null | undefined, ctx: MediaErrorContext): MediaErrorDescription {
  const what = ctx.wanted;
  const Noun = what === "camera" ? "Camera" : "Microphone";
  const alt = what === "camera" ? "You can carry on with voice only and describe what you see." : "You can type instead.";
  if (!ctx.secure) {
    return {
      kind: "insecure",
      title: `${Noun} access needs a secure connection`,
      body: `This page was opened over an insecure (http) address, so the browser will not share the ${what}. Please open the link from your text message or email again.`,
      steps: [],
      canRetry: false,
    };
  }
  const name = error?.name ?? "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return {
      kind: "denied",
      title: `${Noun} access is blocked`,
      body: `Your browser is not letting this page use the ${what}. You can allow it in a few taps, or carry on without it. ${alt}`,
      steps: allowSteps(detectBrowser(ctx.userAgent), what),
      canRetry: true,
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") {
    return {
      kind: "missing",
      title: `No ${what} was found`,
      body: `This device does not seem to have a ${what} the browser can use. ${alt}`,
      steps: [],
      canRetry: false,
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return {
      kind: "busy",
      title: `The ${what} is in use`,
      body: `Another app or tab is using the ${what}. Close it (or end the other call), then tap Try again. ${alt}`,
      steps: [],
      canRetry: true,
    };
  }
  if (name === "unsupported") {
    return { kind: "unsupported", title: `This browser can’t use the ${what}`, body: `Please open the link in Safari (iPhone) or Chrome (Android). ${alt}`, steps: [], canRetry: false };
  }
  return { kind: "unknown", title: `We couldn’t start your ${what}`, body: `Something went wrong. Tap Try again, or carry on without it. ${alt}`, steps: [], canRetry: true };
}

/**
 * When camera + microphone was refused, the camera alone is usually still
 * allowed (people often block only the microphone). Returns the constraints
 * for one more attempt, or null when retrying would not help.
 */
export function mediaFallbackPlan(error: { name?: string } | null | undefined, asked: { video: boolean; audio: boolean }): { video: boolean; audio: boolean } | null {
  if (!asked.video || !asked.audio) return null;
  const name = error?.name ?? "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "NotFoundError" || name === "DevicesNotFoundError") return { video: true, audio: false };
  return null;
}
