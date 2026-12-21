/**
 * Response headers for the server edition. Set from next.config.ts, so they
 * cover pages, API routes and static files alike. The static export (GitHub
 * Pages) cannot set headers, so it gets none.
 *
 * No Content-Security-Policy yet: the pages use inline styles for client
 * colours and blob:/data: media. Add it report-only first.
 */
export interface Header {
  key: string;
  value: string;
}

export function securityHeaders(): Header[] {
  return [
    // Two years, as browsers' preload lists expect. Only honoured over HTTPS.
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // The demo stage embeds the customer view and the console from the same origin.
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Camera and microphone for the customer session on this origin only; nothing else.
    { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];
}

export function securityHeaderRoutes(staticExport: boolean): { source: string; headers: Header[] }[] {
  return staticExport ? [] : [{ source: "/:path*", headers: securityHeaders() }];
}
