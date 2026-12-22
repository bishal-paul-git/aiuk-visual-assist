import { describe, expect, it } from "vitest";
import { describeMediaError, mediaFallbackPlan } from "@/lib/client/media-errors";

const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
const desktop = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

describe("describeMediaError", () => {
  it("explains a declined camera with the steps for iOS Safari", () => {
    const d = describeMediaError({ name: "NotAllowedError" }, { userAgent: ios, secure: true, wanted: "camera" });
    expect(d.kind).toBe("denied");
    expect(d.title).toBe("Camera access is blocked");
    expect(d.steps.join(" ")).toMatch(/aA/);
    expect(d.steps.join(" ")).toMatch(/Website Settings/i);
    expect(d.canRetry).toBe(true);
  });
  it("explains a declined camera with the steps for Android Chrome", () => {
    const d = describeMediaError({ name: "NotAllowedError" }, { userAgent: android, secure: true, wanted: "camera" });
    expect(d.steps.join(" ")).toMatch(/lock icon|padlock/i);
    expect(d.steps.join(" ")).toMatch(/Permissions/);
  });
  it("gives generic desktop steps when the browser is unknown", () => {
    const d = describeMediaError({ name: "NotAllowedError" }, { userAgent: desktop, secure: true, wanted: "camera" });
    expect(d.steps.length).toBeGreaterThan(0);
    expect(d.steps.join(" ")).toMatch(/address bar/i);
  });
  it("tells the customer when there is no camera on the device and offers voice only", () => {
    const d = describeMediaError({ name: "NotFoundError" }, { userAgent: desktop, secure: true, wanted: "camera" });
    expect(d.kind).toBe("missing");
    expect(d.canRetry).toBe(false);
    expect(d.body).toMatch(/voice/i);
  });
  it("names the camera being used by another app", () => {
    const d = describeMediaError({ name: "NotReadableError" }, { userAgent: android, secure: true, wanted: "camera" });
    expect(d.kind).toBe("busy");
    expect(d.body).toMatch(/another app/i);
  });
  it("explains an insecure page", () => {
    const d = describeMediaError(null, { userAgent: desktop, secure: false, wanted: "camera" });
    expect(d.kind).toBe("insecure");
    expect(d.canRetry).toBe(false);
  });
  it("speaks about the microphone when that is what was wanted", () => {
    const d = describeMediaError({ name: "NotAllowedError" }, { userAgent: ios, secure: true, wanted: "microphone" });
    expect(d.title).toBe("Microphone access is blocked");
  });
  it("falls back to a generic message for unknown errors", () => {
    const d = describeMediaError({ name: "WeirdError" }, { userAgent: desktop, secure: true, wanted: "camera" });
    expect(d.kind).toBe("unknown");
    expect(d.canRetry).toBe(true);
  });
});

describe("mediaFallbackPlan", () => {
  it("retries with video only when the first attempt asked for sound and was refused", () => {
    expect(mediaFallbackPlan({ name: "NotAllowedError" }, { video: true, audio: true })).toEqual({ video: true, audio: false });
  });
  it("retries with video only when there is no microphone", () => {
    expect(mediaFallbackPlan({ name: "NotFoundError" }, { video: true, audio: true })).toEqual({ video: true, audio: false });
  });
  it("does not retry a camera-only request", () => {
    expect(mediaFallbackPlan({ name: "NotAllowedError" }, { video: true, audio: false })).toBeNull();
  });
  it("does not retry when the camera is busy", () => {
    expect(mediaFallbackPlan({ name: "NotReadableError" }, { video: true, audio: true })).toBeNull();
  });
});
