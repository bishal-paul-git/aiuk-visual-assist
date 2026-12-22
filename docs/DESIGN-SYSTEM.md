# Design system, information architecture and state design
## Absolute Intelligence Visual Assist

**Last updated:** 2026-12-21
**Scope:** the one design system every screen uses, the information architecture of the four experiences, the user flows, and the state matrix (loading, empty, error, permission denied, camera or microphone blocked, reconnecting, session ended, success). The UX specification in `03-UX-AND-INTERACTION-SPEC.md` is the product intent; this document is how it is built in code. Code lives in `app/globals.css` (tokens) and `components/ui/` (primitives).

---

## 1. Audit on 2026-12-21 (what was found before this work)

Checked by reading the repository, running the suite and opening the live addresses.

| Area | Finding | Evidence |
|---|---|---|
| Code quality | Lint, typecheck and 492 unit tests pass (1 skipped: needs a live Postgres). Server and static builds succeed. | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` |
| Public demo | Live on GitHub Pages, simulated AI, sample data. | `https://bishal-paul-git.github.io/aiuk-visual-assist/` answered 200 |
| Real-testing server | **Suspended by Render for billing** since 13 Nov 2026; `/api/health` returns 503 "Service Suspended". Nothing real can be tested until it is resumed. | Render service `visual-assist`, `suspended: suspended`, `suspenders: ["billing"]` |
| GitHub Actions | Every run since the billing lock ends in `startup_failure` (Uptime, Production check, Nightly backup). CI is not protecting `main` right now. | Actions runs of 20–21 Dec |
| Design tokens | A real palette and type scale exist, but only badges, panels, tables and a `buttonClass()` helper were shared. Buttons, inputs, dialogs, toasts and skeletons were written by hand in each screen (about 60 raw `<button>` elements and 20 raw inputs). | `components/ui/primitives.tsx`, grep |
| Loading states | No `loading.tsx` or `error.tsx` anywhere, so a slow server page showed a blank screen and a thrown error showed the Next.js default. | `find app -name loading.tsx` |
| Camera and microphone | A declined permission showed one generic sentence with no way back; a declined microphone made the camera fail too (one `getUserMedia` call for both). | `components/assist/camera.tsx` |
| Reconnecting | A small amber bar; nothing told the customer what to do after a long outage. | `components/assist/assist-app.tsx` |
| Security headers | None set by the server (no `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS). | `next.config.ts`, grep |
| Simulated versus real | Clearly labelled already: `Simulated AI` tag, `Demo` chip, sandbox badges, catalogue figures on platform pages marked as such. | `components/domain/badges.tsx`, `docs/PROGRESS.md` §5 |

What this work changed is in §7. What is still simulated or unverified is in §8.

---

## 2. Information architecture

Four experiences, one codebase, one design system. Each has its own frame (shell), its own navigation and its own audience.

```
/                         Product landing (server) · demo home (GitHub Pages)
/assist/<token>           CUSTOMER  phone browser, no sign-in, one session per link
/console                  AGENT     live queue → /console/sessions/<id> session workspace
/client                   CLIENT    try it · sessions · results · systems (per organisation)
/platform                 ADMIN     operate · configure · assure · admin (15 modules)
/sign-in, /client/sign-in Sign-in (SSO, trial, client staff, demo picker)
```

| Experience | Primary job | Frame | Navigation |
|---|---|---|---|
| Customer | Show the problem, follow one instruction at a time, reach a person | Dark, full-screen camera stage, client colour as the only accent | None: the session is the page. Transcript and privacy are sheets |
| Agent console | See who is waiting, join, take over, finish | Navy top bar, light workspace, sticky action bar on phones | Live queue, portal link, agent identity, waiting alert |
| Client portal | Try the product, see results for one organisation | Light header with the client's name and colour | Try it · Sessions · Results · Systems |
| Platform | Configure clients, workflows, policies; assure quality | Navy sidebar (desktop) / horizontal strip (phone), scope chip | Operate · Configure · Assure · Admin |

---

## 3. User flows

### 3.1 Customer: camera and voice session
```
Link (SMS/QR/email) → Privacy notice (Agree / No thanks / read notice)
  → Camera & microphone permission (Turn on camera / Voice only / Demo camera in tests)
      ├ allowed ───────────────────────────────┐
      ├ declined → guidance for this browser, Try again, Voice only
      └ no camera on device → Voice only
  → Live session: one instruction card, camera stage, quick replies, speech/typing
      ├ evidence request → frame, hold steady, Capture now, "I saw: …"
      ├ analysing / running an action / guidance
      ├ Human help → Connecting… → person joins (voice/video call, "not recorded")
      ├ connection lost → amber bar; after 8 s a full "Reconnecting" sheet with the reference
      └ End → confirm sheet (End · Talk to a person · Cancel)
  → Ended screen: resolved / ended by the team / ended by you / failed, reference, rating
```

### 3.2 Agent/operator
```
Sign in → Live queue (waiting · with a human · AI handling · recently ended)
  → Session: header, escalation banner, customer camera (live call, snapshots or last frame),
    customer-sees card, request a view, transcript · handover · audit tabs,
    actions: Join → Take over → message / notes / business actions → Return to AI · End (outcome)
```

### 3.3 Client admin / settings
```
/client (trial: watch · be the agent · be the customer · both) → /client/sessions → /client/sessions/<id>
/client/results (pilot report) · /client/systems (business actions, connectors)
/platform/… for configuration (workflows, policies, integrations, teams, brand)
```

### 3.4 History and results
```
/client/sessions, /platform/sessions → session record: transcript, frames, observations with
confidence, actions, audit, device events, tester notes · /client/results → outcomes, handover rate,
cost per session (measured when the model is priced, estimated otherwise, always labelled)
```

---

## 4. Design tokens (`app/globals.css`)

**Colour.** Deep navy chrome, one blue accent, neutral surfaces, semantic colours always paired with a label or icon.

| Token | Value | Use |
|---|---|---|
| `--canvas` / `--surface` / `--surface-2` | `#f3f5f8` / `#fff` / `#f8f9fb` | page · cards · table heads, wells |
| `--line` / `--line-strong` | `#e2e6ec` / `#cfd6df` | borders · inputs |
| `--ink` / `--ink-2` / `--muted` | `#0e1726` / `#3b4758` / `#6a7686` | text, contrast ≥ 4.5:1 on surface |
| `--navy` / `--navy-2` | `#0b1b33` / `#13284a` | chrome |
| `--brand` / `--brand-ink` / `--brand-soft` | `#1d5bd8` / `#1546ad` / `#e9f0fd` | primary actions, links, focus ring |
| `--ok` `--warn` `--danger` `--violet` (+ `-soft`) | | status; violet = human owner |
| customer stage | `#06090f`, white at 12 / 55 / 65 / 95 % | dark camera UI; the client's `brandColor` is the only accent |

**Type.** Geist Sans, Geist Mono for references and figures (`.tabular`). Scale: 11 (badge), 12/13 (meta, table), 14/15 (body), 17 (customer instruction), 20 (page title), 24–34 (hero). British English, sentence case, verbs first on buttons.

**Space and shape.** 4 px grid; `--radius-sm/md/lg/xl` = 6 / 8 / 12 / 16 px; controls are 36 px (`md`), 28 px (`sm`) and 44 px (`lg`, the default on touch screens). Minimum touch target 44 × 44 px on phones (`.touch-target`).

**Motion.** `--dur-fast/base/slow` = 120 / 200 / 320 ms, `--ease-out`; every animation stops under `prefers-reduced-motion`.

**Focus.** 2 px brand outline, 2 px offset, on `:focus-visible` everywhere; on the dark stage the outline is white.

---

## 5. Components (`components/ui/`)

| Component | File | Notes |
|---|---|---|
| `Button`, `IconButton`, `buttonClass` | `button.tsx` | variants primary · secondary · ghost · danger · navy · brand (client colour); sizes sm · md · lg; `loading` sets `aria-busy` and a spinner, keeps width; icon-only buttons need `label` |
| `Field`, `Input`, `Textarea`, `Select` | `field.tsx` | label always visible, hint and error linked with `aria-describedby`, `aria-invalid` on error, 44 px tall on touch |
| `Dialog` | `dialog.tsx` | native `<dialog>`: focus moves in, Esc and backdrop close, focus returns; bottom sheet on phones, centred on desktop; `tone="danger"` for destructive confirms |
| `Toast`, `ToastProvider`, `useToast` | `toast.tsx` | polite live region, max 3, 6 s (errors stay until dismissed), never for things the user must act on |
| `Skeleton`, `SkeletonText`, `PageSkeleton` | `skeleton.tsx` | shape of the page it stands for, `aria-busy` wrapper; used inside components that wait (`SessionGate`), not as route `loading.tsx` (see §7) |
| `Callout` | `callout.tsx` | info · ok · warn · danger with icon + title + body; `role="alert"` for danger |
| `Spinner` | `spinner.tsx` | only inside a button or a status chip, never alone on a page |
| `Badge`, `Dot`, `Panel`, `PageHeader`, `Stat`, `KeyValue`, `EmptyState`, `Table`, `Meter` | `primitives.tsx` | unchanged API |
| Domain badges | `components/domain/badges.tsx` | status, owner, outcome, confidence, `SimulatedTag` |

Rules: never colour alone; every icon-only control has an accessible name; errors never blame the user and always say what to do next; empty states say what will appear and how to make it happen.

---

## 6. State matrix

| State | Customer (`/assist`) | Agent console | Client portal | Platform |
|---|---|---|---|---|
| Loading | Server renders the session; query-string route shows a stage skeleton | `loading.tsx` queue/session skeleton | `loading.tsx` list skeleton | `loading.tsx` dashboard skeleton |
| Empty | Quick replies prompt the first message | "Nobody is waiting" with what will appear | "No sessions yet" + Start | per module `EmptyState` |
| Error (render) | `error.tsx`: "We couldn't load this session", Try again, reference kept | `error.tsx` with Try again and Back to queue | `error.tsx` | `error.tsx` |
| Error (action) | red notice above controls, dismissable | toast (errors persist) + inline alert | inline | inline |
| Permission denied | guidance per browser (iOS Safari: aA → Website settings; Android Chrome: lock icon → Permissions), Try again, Voice only | — | — | — |
| Camera blocked / black | "black picture" notice, after 8 s continue by description | "Customer camera is off (voice only)" | — | — |
| Microphone blocked | camera continues without sound; "Microphone blocked, type instead" chip; typing opens | voice-call label says no mic | — | — |
| No camera on device | Voice only offered first | — | — | — |
| Reconnecting | amber bar; after 8 s a sheet: "Reconnecting… your session is safe", reference, Keep waiting | header dot "Reconnecting" | banner | banner |
| Session ended | Ended screen: resolved · ended by the team · ended by you · couldn't continue; rating | outcome badge, actions hidden | record view | record view |
| Success | "All sorted" card, "I saw: …" after each read, rating thanks | toast "Message sent" etc. | checklist ticks | saved/published badges |
| Denied (role) | — | "This belongs to another client" / view-only notice | sign-in with reason | sign-in with reason |
| Not found | "This link isn't valid" | "Session not found" | | |

---

## 7. Changed on 2026-12-21

- Tokens for radius, motion and touch targets; white focus ring on the dark stage.
- New primitives: `Button`, `IconButton`, `Field`/`Input`/`Textarea`/`Select`, `Dialog`, `Toast`, `Skeleton`, `Callout`, `Spinner`, each with node-side render tests (`tests/ui-primitives.test.ts`).
- Customer flow: media errors explained per browser (`lib/client/media-errors.ts`, tested), microphone-declined fallback keeps the camera, reconnecting sheet after 8 s, end-confirm uses `Dialog`, ended screen distinguishes who ended it, query-string route shows a skeleton.
- `error.tsx` for console, client, platform and the customer route, plus `global-error.tsx`, all on one `RouteError` component (plain words, Try again, a way back, the error digest in small print).
- No route-level `loading.tsx`: with one in place Next.js streams the shell with HTTP 200 before a page can call `notFound()`, so another client's session URL stopped answering 404 (caught by `e2e-server/client-portal.spec.ts`). Loading states are therefore in the components that actually wait: `SessionGate` shows a skeleton of the customer page, buttons show `loading`, and `PageSkeleton` is available for client-side data loads.
- Screenshots (mobile 390×844 at 2×, desktop 1440×900) before and after, including the new states: `docs/screenshots/2026-12-21-ux/`.
- Not verified on a real phone: the per-browser permission steps were tested as text (unit tests); in headless Chromium the camera is simply absent, so the screenshots show the "No camera was found" variant, not the "blocked" one.
- Security headers for the server edition (`lib/server/security-headers.ts`, tested): HSTS, `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN` (the demo stage embeds the customer view from the same origin), `Referrer-Policy`, `Permissions-Policy` (camera and microphone for this origin only).

## 8. Still simulated, catalogue or unverified

- Every session on the public demo and in this environment runs on the **scenario simulator** (`Simulated AI` tag). Real AI, voice, SMS and live video only run on the Render server, which is suspended.
- Platform health, integration latency and error-rate figures on some platform pages are **catalogue values**, labelled, not live monitoring.
- `line_test` has no built-in implementation; sandbox until a client API or n8n is connected.
- A Content-Security-Policy is not set yet: the pages use inline `style` for client colours, `data:` and `blob:` media. Add it report-only first, then enforce.
- Nothing here was verified on a real phone today (no device in this environment). The Playwright phone profile was used for layout and screenshots.
