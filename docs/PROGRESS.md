# Build progress log
## Absolute Intelligence Visual Assist

This is the single place for build status. Update it with every change that alters what works, and add a dated entry to the log at the bottom. The newest entry goes first.

**Last updated:** 2026-12-22

---

## 1. Where things are

| What | Where | Status |
|---|---|---|
| Code | github.com/bishal-paul-git/aiuk-visual-assist (`main`) | Every push runs lint, typecheck, unit tests, both builds and browser tests. **GitHub Actions is not running** (every workflow since 2026-12-20 ends in `startup_failure`, account billing lock). On 2026-12-22 the owner had the three scheduled workflows disabled so they stop producing failed runs: Uptime, Production check, Nightly database backup. CI, Pages deploy and the photo workflows stay enabled but only run on push or by hand. Owner step: GitHub billing, then re-enable the three in Actions ("Enable workflow") |
| Public demo | https://bishal-paul-git.github.io/aiuk-visual-assist/ | Live. Simulated AI and sample data, for walkthroughs |
| Team testing guide | https://bishal-paul-git.github.io/aiuk-visual-assist/test/ | Live |
| Real-testing server | https://visual-assist-7viw.onrender.com | **Suspended by Render for billing since 2026-11-13** (checked through the Render API on 2026-12-21; `/api/health` answers 503 "Service Suspended"). Owner step: settle the workspace invoice and payment method in the Render dashboard, then Resume the service; auto-deploy from `main` is still on |
| Database | Supabase, schema `visual_assist` | Connected (`DATABASE_URL`). Tables sessions, frames, config and qa, with RLS on |
| n8n receiver | n8n.automationworkflows.io, workflow "Visual Assist · Business Actions (Northline)" | Published. Rejects a wrong secret; a correctly signed call has not yet reached it from the server |

## 2. What is switched on in the real-testing server

The table comes from `/api/capabilities` (reported by the owner, 2026-10-23) and from the Render service settings and logs (read by Claude through the Render connector, 2026-10-24).

| Capability | State | Provider |
|---|---|---|
| Real AI (reasoning and photo reading) | On | Claude (Anthropic) |
| Speech to text (iPhone voice input) | On | ElevenLabs Scribe |
| AI voice | On | ElevenLabs |
| SMS customer links | On | Twilio |
| Live video relay (4G/5G) | On | Twilio TURN |
| Database | On | Supabase Postgres |
| Business actions (Northline) | On for 5 tools: create_ticket, update_case, book_engineer, order_replacement_router, issue_account_credit, all Built-in (set by `INTEGRATIONS_CONFIG` on Render, so locked on the Integrations page) | Built-in |
| Line test | Sandbox, until the n8n secret is entered on Platform → Integrations (Client API or n8n) | n8n (ready) |
| Email links | Off (optional) | Resend |
| Company sign-in (SSO) | Built, not connected | Entra ID or Okta |

## 3. Verified vs. not yet verified

**Verified by automated tests on every change:**
- Session flow, workflow engine, policy checks, handover and role access.
- Postgres store (PGlite) and the HTTP connector contract.
- n8n Code node against the real connector.
- Built-in actions, encrypted secret storage and the connector editor API.
- Browser tests: the static demo (10) and the server edition (5). The server tests cover a phone and a laptop in one session, and a client admin connecting business actions.

**Verified by hand:**
- Render deploy, the Supabase tables, the capabilities list above, and the n8n rejection of a wrong secret.

**Not yet verified, and needed before showing Keith:**
- One full real session: an SMS link to a real phone, the camera, Claude reading a real router, Human help, and an agent joining and taking over with live video. To be done on an iPhone and an Android phone, each on Wi-Fi and 4G/5G.
- Claude's accuracy on real router photos (the `npm run eval:photos` harness is ready; it needs 30–50 photos).
- A business action from a live session landing as a built-in record or in n8n.
- The deployment check from outside. This build environment cannot reach `onrender.com`; it needs `onrender.com` allowed under Network access.

## 4. What the product does today

- **Customer (phone browser, no app):** consent, camera, voice or text, the AI guides them through the approved router workflow, photos are read by Claude with confidence gating, and a Human help button.
- **Agent console:** live queue, join, take over, live video, messages, notes, business actions under policy, return to AI, and end.
- **Client portal (`/client`):** a simpler portal for clients to try the product and see results for their own organisation only.
- **Management platform (admin portal, `/platform`):**
  - Clients, AI agents and visual workflows, with versioning and four-eyes publish.
  - Policies.
  - Teams.
  - Integrations: connect business actions per client.
  - QA review and evaluations.
  - Analytics, costs, audit logs, system health and settings.
- **Business actions:** each tool runs in one of three modes, set on Platform → Integrations:
  - *Built-in*: Visual Assist creates and keeps the record, such as a ticket, case, engineer booking, replacement router order, credit or claim evidence.
  - *Client API or n8n*: a signed HTTPS call to the client's system.
  - *Sandbox*: pretend results.
- **Security:**
  - Role-based access with 5 roles and client isolation.
  - Signed session cookies; OIDC SSO is ready.
  - PII redaction and an audit trail.
  - Connector secrets are encrypted at rest and never shown.

## 5. Known limits (honest)

- `line_test` has no built-in option, because it needs a real network diagnostics API. Until a client API or n8n is connected, it stays on the sandbox in real sessions, and the console labels its result accordingly. The n8n workflow's line test is also a stand-in that reports "no fault".
- Voice is turn-based: the customer cannot interrupt the AI. Streaming voice is the next large piece of work.
- Only the Router v3 workflow is fully runnable. The others are defined but not tuned.
- The server is a single Render instance, which is right for testing but not for customer volumes.
- The platform pages contain catalogue figures (integration latency and error rates, some health values). They are labelled, but they are not live monitoring.

## 6. Open items

| # | Item | Owner | Blocked on |
|---|---|---|---|
| 1 | Line test to n8n: on Platform → Integrations select line_test, choose Client API or n8n, paste the URL and secret, then Save and Test | Owner | The secret file (Claude cannot copy secrets) |
| 2 | Full real-device session, then fill in the device results | Owner + Claude | A phone and a laptop |
| 3 | 30–50 router photos plus `labels.csv`, then run the photo accuracy report | Owner (photos), Claude (report) | Photos |
| 4 | Render logs, deploys and settings are readable by Claude (Render connector). A direct HTTP check still needs `onrender.com` allowed in this environment's network settings | Owner | Optional |
| 5 | One-page results report for Keith | Claude | Items 2 and 3 |
| 6 | Real line-test API from a client, or decide that n8n stays as the stand-in | Owner | Client |
| 7 | Streaming voice with barge-in | Claude | After the device tests |

## 7. Test counts (latest run)

| Suite | Result |
|---|---|
| Unit tests | 425 (424 passed, 1 skipped, needs a live Postgres) |
| Static demo browser tests | 10 |
| Server edition browser tests | 5 |
| Builds | Server and static both build |

---

## Log

### 2026-12-22 — Project handoff written

`docs/HANDOFF.md` created (reference VIS-HANDOFF-2026-12-22): status, remaining work, owner decisions VIS-DEC-01…06, operations and evidence. Erudience Console sync pending (Console MCP unreachable, no key); the paste-ready record is in that file's §7.

### 2026-12-22 — Scheduled GitHub workflows switched off (owner decision)

Every scheduled run (Uptime every 15 min, Production check 06:17 UTC, Nightly database backup 02:17 UTC) has failed at start-up since 2026-12-20 because the GitHub account is locked for billing, so they produced only red runs. At the owner's request the three were disabled by hand in Actions (state `disabled_manually`); nothing else changed and no other scheduled task was touched. To restore after billing is fixed: Actions → each workflow → "Enable workflow", or `gh api -X PUT repos/bishal-paul-git/aiuk-visual-assist/actions/workflows/<id>/enable` with ids 407477565 (Uptime), 399841872 (Production check), 418688590 (Nightly database backup). Until re-enabled there is no uptime monitoring, no daily production check and no nightly backup.

### 2026-12-21 — Design system and production states (branch `claude/pensive-noether-22wtgv`, draft PR)

Audit first (all checked on the day): lint, typecheck and 492 unit tests passed on `main`; the public demo answers 200; the Render server is suspended for billing; GitHub Actions fails at start-up. The UI had tokens but no shared button, input, dialog or toast (about 60 hand-styled buttons and 20 inputs), a generic "camera could not start" message that also failed when only the microphone was refused, a one-line reconnecting bar, no error boundaries and no security headers. Design and state matrix: `docs/DESIGN-SYSTEM.md`.

- **New: one component set** in `components/ui/`: `Button`/`IconButton` (loading, 44 px touch targets, client colour), `Field`/`Input`/`Textarea`/`Select` (visible labels, hint and error wired for screen readers), `Dialog` (native, bottom sheet on phones), `Toast`, `Skeleton`, `Callout`, `Spinner`. Tokens for radius, motion and touch targets in `globals.css`; reduced motion switches every animation off.
- **New: every customer state designed and built.** Camera or microphone refused, missing, in use, insecure page or unsupported browser each get a title, plain explanation and the steps for that browser (iOS Safari, Android Chrome, others). If only the microphone is refused the camera still starts and the keyboard opens. Offline for more than 8 s shows a sheet that says the session is safe and gives the reference. End confirm is a proper dialog with "Talk to a person instead". The ended screen says whether the customer, the team or a failure ended it. The customer page shows a skeleton while loading.
- **New: error boundaries** for console, client portal, platform and customer routes, and a global one, each with Try again and a way back.
- **New: security headers** on every server response (HSTS, nosniff, `X-Frame-Options: SAMEORIGIN`, referrer policy, Permissions-Policy allowing camera and microphone for this origin only). No Content-Security-Policy yet (inline client colours and blob media would break; add report-only first).
- **Changed:** client sign-in, consent, permissions, rating and the test-session launcher use the shared components; copying a link and sending a note or message confirm with a toast.
- **Tests:** 34 unit tests added (526 pass, 1 skipped). Server browser tests: all 9 spec files pass locally (21 tests); two expectations updated because the ended screen now says "The team has ended this session" when an agent ends it. Static demo browser tests: 14 pass. Both builds pass (server about 30 s, static about 27 s). Home page HTML grew from 46 KB to 47 KB; the customer page from 27 KB to 36 KB (the explanations and dialog are in the first paint).
- **Removed during the work:** route-level `loading.tsx` files, because streaming them turned a not-found session into HTTP 200 (the browser test caught it).
- **Still simulated / not done:** nothing in this change touches the AI, video or business-action paths; the server edition could not be run against the real Render service (suspended); nothing was checked on a physical phone. Screenshots: `docs/screenshots/2026-12-21-ux/`.

### 2026-11-04 — First real-photo accuracy result (live AI)

- 63 freely licensed photos of real routers, modems and other things from Wikimedia Commons, labelled by eye (branch `eval-photos-v1`), each read by the live AI via `/api/qa/photo-check`.
- First run: definite readings 97% right; two standalone cable modems were called "not a router". Fixed in the reading guide.
- Second run: **definite readings 57 of 57 right (100%)**, never carried on with a wrong reading, all 29 routers and modems recognised, power, Wi-Fi and cables all right, never guessed at something it couldn't see. 3.4 s and about 1.3p per photo.
- Still to improve: it asks for a retake fairly often (26 of 67), mostly on photos with no device at all (streets, landscapes), where "please show me the router" is the right answer, and on two internet lights it wasn't sure of. Needs photos from real homes.

### 2026-11-04 — Launch features

- Company sign-in by email: `OIDC_EMAIL_ACCESS` gives an address or a whole domain a role (and client), so Microsoft, Google or Okta sign-in works without setting up groups.
- `TRIAL_LOGIN_ENABLED=0` switches the public trial login off.
- Platform → Settings → **Reset test data** deletes every conversation of a client (database too).
- Platform → Clients → **Edit brand**: name customers see, assistant name, colour, support line; the AI's greeting follows it.
- Uptime check every 15 minutes (GitHub emails on failure); daily full check continues.
- Fixed: clients and assistants were held separately by different parts of the server, so a change made in one place wasn't seen in another; now shared.
- `docs/LAUNCH.md`: the exact settings for each launch step.

### 2026-10-30 — Fixes from the owner's live test

- Found in the live sessions: the phone camera sent black pictures (540×960, ~4.8 KB each), so the AI could not see anything and handed over after three tries. Now black frames are never sent; the customer is told to check nothing covers the camera; after 8 s the AI carries on by description.
- Found: the call between customer and agent only ran with the camera on, so a voice-only customer and the agent could not talk. Now the call runs as a voice call when the camera is off (agent screen: "Voice call with the customer").
- New: every session records what each device did (browser, voice played/blocked/failed, black camera, call connecting/live/failed and why, from both sides), visible in the agent screen's audit tab.
- Changed: the AI model name no longer appears on the agent screen or the test launcher; the trial agent is called Alex Morgan (customers heard "Hi, it's Demo").
- Tests: server browser tests for a voice-only call between customer and agent, and for a camera that only gives black pictures.

### 2026-10-30 — Demo brand "X Telecom"; clean start; photo evaluation

- The demo client is now called **X Telecom** everywhere testers look (portal, customer screen, AI's greeting, router name "X Telecom Hub 4"). The trial login is demo@xtelecom.example (internal id unchanged).
- All earlier test conversations were deleted, so the portal starts empty. The production check's own test conversations are labelled and hidden from the client portal.
- Photo evaluation: real router photos are collected from Wikimedia Commons (freely licensed, attributed) on the `eval-photos` branch and read by the live AI through `/api/qa/photo-check`.

### 2026-10-30 — Verified on the live server; stale-workflow fix

- Found: the live server was running a copy of the workflows saved in the database on 25 Oct, so the camera-free route, approved answers, reading guides and training notes never reached it. Fixed: built-in workflows nobody has edited on the platform now always come from the code.
- New: a production check on GitHub (`.github/workflows/production-check.yml`) after every deploy and every morning. It checks what is switched on and runs one real conversation with the real AI. First passing run: login, real AI understands the problem, no-camera description ("the second light is orange" → cable check), an approved answer to a question, Human help, agent joins and greets, tidy-up.

### 2026-10-30 — AI training content, positioning

- AI: every item the AI reads from a photo now has a reading guide (labels and symbols, what each value looks like, glare, LAN vs broadband port, single-light hubs such as BT Smart Hub), sent with every photo.
- AI: nine approved answers (restart time, what amber means, settings kept, don't press reset, safety, where the cable is, camera privacy, Wi-Fi vs internet light, speaking to a person). Customers can now ask a question mid-step and get a correct answer, then carry on.
- AI: more training notes (Northline Hub 4 layout, devices shown by mistake, glare, lights described by position) and examples for each kind of answer.
- New: `docs/POSITIONING.md`.

### 2026-10-30 — Tester feedback round: roles, alerts, sign-in

- Fixed: the waiting-customer alert rang forever for an old request (from 26 Oct) and "Turn off" was not remembered. Now it only alerts for requests from the last 15 minutes, rings at most three reminders per customer, stops when hidden, and stays off once turned off.
- Fixed: picking a team member on the sign-in pages asked for the staff password. Now agents, supervisors and reviewers sign in with one click; only admin accounts (marked "Admin") need it.
- New: the trial page asks "What would you like to try?" with four choices: Watch a full demo (both sides play themselves, with voices), Be the support agent (a pretend customer calls in and you take the call), Be the customer, and Play both sides. The confusing "text the link to a phone" box is gone.
- New: in demos the pretend customer speaks in its own voice (George), so you hear both sides of the call.

### 2026-10-29 — Testing guided inside the product

- The trial page now guides the test itself, so testers need no document:
  - a **QR code** next to the customer link: scan it with the phone to open the customer view;
  - a live **test checklist** (8 things to try), ticked off from the real conversation as it happens, with the next thing to try spelled out;
  - **How did it go?** at the end: "It worked well" or "I found a problem" plus a note, saved on that conversation's record (shown under "Notes and tester feedback" in Sessions).
- Removed the static "Things worth trying" box; the checklist replaces it.

### 2026-10-29 — Walk-through review: clearer screens

- Walked the whole trial as a first-time tester, with screenshots, and fixed what was unclear:
  - the customer now sees what the AI read in each picture ("I saw: Internet light: off"), instead of the next instruction replacing it silently;
  - **Capture now** is readable over the camera picture;
  - the agent screen says "The customer asked for a person, so a person finishes this conversation" instead of a system code;
  - the portal's conversation list updates by itself.
- New: `docs/TESTER-GUIDE.md`, a one-page, 10-minute guide to send to testers.

### 2026-10-29 — Human handover fixed, agent alert, one voice, avatar, no-camera help

- Fixed: when a customer asks for a person, the agent who presses **Join session** is put in charge straight away and greets the customer by name. Before, joining only watched, so the customer heard nothing until **Take over** was pressed.
- New: agents are alerted. The console and the client portal play a chime (repeated every 15 s while someone waits), show a **Join now** banner, flash the tab title and send a desktop notification. Press **Turn on alerts** once, because browsers block sound until a click.
- Changed: one British voice (Georgia K) speaks every line, the AI's and the agents' typed messages. If the plan refuses it, Alice is used from then on, never switching back. The phone's own voice is no longer used on the real server; if the voice service fails, the line stays as text.
- New: an assistant avatar on the customer screen, which moves its mouth while speaking. When the camera is off it fills the screen; a person shows as their initials.
- New: help without a camera. If the camera is off, turned off, or the customer says they can't show it, the AI asks them to describe the lights and guides the cable check by touch, then the restart. Training notes cover how customers describe the lights.
- Test text: the sender is `+447863750600`. The first test was sent to the same number, which Twilio refuses; it must go to a different mobile.

### 2026-10-28 — The assistant talks; better British voices; AI training

- Fixed: the assistant and agent now speak aloud. Phones refuse sound until the person taps, so the app unlocks audio on the first tap (agree, camera, anything) and uses one audio player for the whole session. If a phone still blocks it, a **Tap to hear the assistant** button appears and repeats the last line.
- Changed: on the real server every line is spoken live by the voice service (new British voices: Georgia K for the assistant, Ali and Craig for agents). If the service refuses a voice for plan reasons, stock British voices (Alice, George) are tried. The recorded clips are used only on the public demo.
- Changed: the voice provider's real error now appears in the Render logs and in `GET /api/tts`; `npm run check:deployment` speaks a test line and fails if it cannot.
- New: AI training notes per workflow (`aiNotes`), added to the AI's instructions and shown to admins. The AI is also told to use British English and never to report what it cannot see. `docs/AI-TRAINING.md` explains the full training loop.
- Not done: the session record does not yet say whether the customer heard the voice; real-phone check still needed.

### 2026-10-27 — A real client experience: landing page, login, two-sided trial

- New: the server's front page (`/`) is now a short marketing page for the product, with a **Try it now** button. The GitHub Pages demo keeps its walk-through home page.
- New: a trial login. The email and password are already filled in on `/client/sign-in`; the tester clicks **Log in**. It signs in as a supervisor of Northline (`Demo Tester`), so one login can play the customer and the agent, and it cannot change settings. Wrong passwords are throttled, and the account may start 40 conversations a day (`TRIAL_*` settings in `docs/TEAM-TESTING.md`).
- New: the portal's first page is a guided two-sided trial. The tester starts a conversation (real AI with a real camera, or a guided example), then gets two clearly labelled cards, **Be the customer** and **Be the human agent**, and a live banner that says whose turn it is and what to do, taken from the real session. The latest messages from both sides show underneath.
- Checked end to end in a real browser: landing page, login, start, customer on a phone (consent, camera, typing), Human help, agent joins, live video reaches the agent with real frames, take over, chat both ways, End, and the record shows everything. Also an agent who steps in on their own handing back to the AI. When a customer asks for a person, policy keeps a person on the call, and Return to AI shows why it is unavailable.
- New: optional `STAFF_SIGNIN_PASSWORD`. Without it anyone with the address can pick any staff account on `/sign-in` (the existing demo sign-in). **Recommended to set it before sharing the address widely.**

### 2026-10-26 — Client portal

- New: a separate portal for clients at `/client`, with its own sign-in (`/client/sign-in`, client staff only). The admin portal at `/platform` is unchanged.
- Pages:
  - Home: a four-step guide, what is switched on in plain words, what the signed-in role can do, and the client's latest sessions.
  - Sessions and session detail: conversation, what the AI saw, business actions with references.
  - Results: live AI compared with scripted scenarios, as measured.
  - Systems: how each business action runs.
- Each client sees only its own data. Another client's session is reported as not found. Absolute Intelligence staff can preview any client with `?org=`.
- After sign-in, client staff now land in the client portal and platform staff in the admin portal.
- Brightwater and Harbour have no published workflow yet (in review, draft), so only Northline can start sessions.
- Tests: 9 unit tests, 4 server browser tests and 3 static browser tests added.

### 2026-10-24 — Business actions switched on in the real server

- Through the Render connector: set `INTEGRATIONS_CONFIG` so Northline's create_ticket, update_case, book_engineer, order_replacement_router and issue_account_credit run as Built-in. The deploy went live, the Postgres store is ready, and there were no errors or warnings at start.
- Line test stays on the sandbox until the n8n secret is entered on the Integrations page.

### 2026-10-23 — Direct integrations, built in

- New: Platform → Integrations lets a platform or client admin connect each business action without editing server settings:
  - choose Built-in, Client API or n8n, or Sandbox for any set of tools;
  - paste the endpoint and secret once;
  - press Test to send one real call and see the result in plain English.
- New: built-in actions. Visual Assist itself records tickets, case updates, engineer bookings (next weekday, 08:00–13:00), router orders, credits and claim evidence, each with a reference, and lists them under "Recent real business actions" with a link to the session.
- New: secrets entered on the page are stored encrypted (AES-256-GCM, key from `AUTH_SECRET`) with the configuration in Supabase. The `INTEGRATION_SECRET_*` env vars still win. Every change is audited as `security.connector_changed`.
- Changed: the header now says "Testing environment" on a server started without sample data, instead of "Demo environment · sample data".
- Changed: `/api/capabilities` lists built-in connectors with their mode, and `npm run check:deployment` reports them.
- Tests: 7 unit tests and 2 server browser tests added.

### 2026-10-18 — n8n receiver

- The n8n workflow for Northline is built and published. It checks a hashed secret, rejects other clients, de-duplicates retries and answers six tools. Its Code node is in `integrations/n8n/`, with a contract test.

### 2026-10-13 to 2026-10-17 — Go-live readiness

- Supabase Postgres store, Claude timeouts and retry, Twilio TURN, the deployment check, the router photo evaluation harness, server browser tests and the empty start for the real server (`SEED_SAMPLE_SESSIONS=0`).
- The Render server was deployed with Claude, ElevenLabs, Twilio and Supabase connected.

### Before 2026-10-13

- Full visual product and domain foundation:
  - customer app, agent console and management platform;
  - workflow and policy engines, RBAC, OIDC, the signed client API contract and live video;
  - server speech to text, team testing guide and the public demo.
