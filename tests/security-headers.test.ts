import { describe, expect, it } from "vitest";
import { securityHeaders, securityHeaderRoutes } from "@/lib/server/security-headers";

describe("securityHeaders", () => {
  const map = Object.fromEntries(securityHeaders().map((h) => [h.key, h.value]));
  it("stops the pages being framed by other sites but keeps the same-origin demo stage", () => {
    expect(map["X-Frame-Options"]).toBe("SAMEORIGIN");
  });
  it("allows camera and microphone for this origin only", () => {
    expect(map["Permissions-Policy"]).toContain("camera=(self)");
    expect(map["Permissions-Policy"]).toContain("microphone=(self)");
    expect(map["Permissions-Policy"]).toContain("geolocation=()");
  });
  it("sets the usual hardening headers", () => {
    expect(map["X-Content-Type-Options"]).toBe("nosniff");
    expect(map["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(map["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
  });
  it("never sets a Content-Security-Policy yet (inline brand colours would break)", () => {
    expect(map["Content-Security-Policy"]).toBeUndefined();
  });
  it("applies to every path in the server edition and to none in the static export", () => {
    expect(securityHeaderRoutes(false)).toEqual([{ source: "/:path*", headers: securityHeaders() }]);
    expect(securityHeaderRoutes(true)).toEqual([]);
  });
});
