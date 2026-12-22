# Project handoff — Absolute Intelligence Visual Assist

**Handoff reference:** VIS-HANDOFF-2026-12-22 · **Date:** 22 December 2026 (UTC) · **Author:** Claude (session on branch `claude/pensive-noether-22wtgv`)
**HQ sync:** pending (Erudience Console MCP connection failed in this session; no Console key or grant exists for it). See §7.

This is the single handoff record for the project. Update it in place on later handoffs; do not create a second file. Detailed build history stays in `PROGRESS.md`; the product and system reference is `SYSTEM-AND-PRODUCT.md`.

---

## 1. Project overview

| Item | Value |
|---|---|
| Product | Absolute Intelligence Visual Assist: camera-first, AI-guided customer support over a phone browser (no app), with human agent handover, client portal and management platform. First flow: home router troubleshooting for a telecom pilot. |
| Console project ID | VIS (mapping VIS = aiuk-visual-assist, per erudience.ai PR #131; unverified against D1 in this session) |
| Repository | github.com/bishal-paul-git/aiuk-visual-assist |
| Default branch | `main` at `471d9a4` |
| Working branch | `claude/pensive-noether-22wtgv` at `fb6af50` (draft PR #3) |
| Public demo (static, simulated) | https://bishal-paul-git.github.io/aiuk-visual-assist/ — answers 200 (2026-12-22) |
| Team testing guide | https://bishal-paul-git.github.io/aiuk-visual-assist/test/ |
| Real-testing server | https://visual-assist-7viw.onrender.com — **suspended by Render for billing since 2026-11-13**; `/api/health` answers 503 (2026-12-22). Render service `visual-assist`, Starter plan, Oregon, Docker, auto-deploy from `main`. |
| Staging | None. The static demo serves as the sales demo; the Render service is the only server edition. |

**Vision and approved requirements** (decisions log in `SYSTEM-AND-PRODUCT.md` §12): managed SaaS with paid pilots, telecom first; stay on cheap hosting with a free nightly backup until paying clients; Home Telecom as placeholder first pilot; build the full product with demo data first; sales demo is the free static site. Owner decisions on 2026-12-21/22: design system and production-grade UI states (delivered in PR #3, draft only); do not merge, deploy or spend without a separate go; GitHub billing is the owner's step; the three scheduled GitHub workflows are disabled until billing is fixed.

**Architecture:** Next.js 16.2 App Router (React 19, TypeScript strict, Tailwind v4), two builds: server edition (Docker on Render, Postgres on Supabase schema `visual_assist`, security headers from `lib/server/security-headers.ts`) and static edition (`STATIC_EXPORT=1`, GitHub Pages, simulated AI and sample data). Domain code in `lib/` (session engine, workflow and policy engine, projections, integrations, store), UI in `components/` with the shared primitives in `components/ui/`. Diagram and layers: `SYSTEM-AND-PRODUCT.md` §4, `02-SYSTEM-ARCHITECTURE.md`.

## 2. Current development status

State labels: **production verified** (seen working on the Render server or Pages), **built, tested, not live** (unit and browser tests pass locally; server suspended), **simulated**, **unverified**.

| Area | State | Evidence |
|---|---|---|
| Static demo on GitHub Pages | Production verified (200, 2026-12-22) | URL above |
| Server edition on Render | Was production verified on 2026-10-24 (capabilities table in `PROGRESS.md` §2); **offline since 2026-11-13** | Render API: `suspended: billing` |
| Customer flow (consent, camera, voice/text, Claude photo reading with confidence gating, Human help) | Built, tested, not live | `tests/`, `e2e-server/` |
| Agent console (queue, join, take over, live video, notes, business actions, return to AI, end) | Built, tested, not live | same |
| Client portal `/client`, platform `/platform` (clients, agents, workflows with four-eyes publish, policies, teams, integrations, QA, analytics, audit) | Built, tested, not live | same |
| Business actions: Built-in mode for 5 Northline tools | Built, tested, not live | `lib/integrations/` |
| Line test | **Simulated** (sandbox) until a client API or n8n secret is entered | `PROGRESS.md` §5 |
| Platform analytics/health figures | **Labelled catalogue figures, not live monitoring** | `PROGRESS.md` §5 |
| Real device session (iPhone + Android, Wi-Fi and 4G) | **Unverified** | `PROGRESS.md` §3 |
| Claude accuracy on real router photos | **Unverified** (harness `npm run eval:photos` ready, needs 30–50 photos) | `AI-TRAINING.md` |
| Business action landing in n8n from a live session | **Unverified** | `PROGRESS.md` §1 |
| Design system, every customer error state, reconnect sheet, error boundaries, security headers (PR #3) | Built, tested locally, **not merged** | §6 below |

**Integrations and dependencies** (all keys live only in Render env vars, none in repo): Anthropic Claude (vision and language; `@anthropic-ai/sdk`), ElevenLabs (voice, speech to text; Deepgram optional), Twilio (SMS links, TURN relay), Resend (email links, off), Supabase Postgres (`pg`), n8n receiver on n8n.automationworkflows.io (published, rejects wrong secret; no signed call received yet), OIDC SSO (built, not connected). Full variable list: `PRODUCTION-READINESS.md` §2, `DEPLOYMENT.md`.

**Active sessions and pull requests**

| PR | Title | State | Note |
|---|---|---|---|
| #3 | Design system, customer-flow states, error boundaries and security headers | Draft, head `fb6af50`, mergeable but CI shows failures | CI jobs never start: GitHub account billing lock. Awaiting owner review and separate merge go. PR watch stopped on 2026-12-22 at owner request. |
| #2 | docs: add Worksheet handoffs for Claude | Open since 2026-12-14 | Not from this session; stale, owner to close or merge. |
| #1 | Visual MVP (mock data) | Open since 2026-10-03 | Historic; superseded by `main`. Owner to close. |

No other Claude session is known to be working on this repository. The erudience.ai PR #52 (Console grant check) is handled by another session and is now closed.

## 3. Remaining work

**Already recorded plans** (`SYSTEM-AND-PRODUCT.md` §11, `LAUNCH-PLAN.md`, `PROGRESS.md` §6): boiler and home-damage flows to published quality; no-code flow step editor; monthly usage report per client; company sign-in before a second client; Frankfurt or free-plan move; streaming voice with barge-in; one-page results report for Keith after device and photo tests.

**Recommended next steps in priority order**

| P | Task | Owner | Acceptance criteria |
|---|---|---|---|
| P0 | Fix GitHub billing, re-run the failed CI jobs on PR #3, re-enable the three disabled workflows (ids 407477565 Uptime, 399841872 Production check, 418688590 Nightly database backup) | Owner, then Claude | CI on `fb6af50` green (checks, e2e, e2e-server, docker); workflows show `active`; one Uptime run succeeds |
| P0 | Resume the Render server (settle invoice) or recreate it on the free plan in Frankfurt | Owner | `/api/health` returns 200; `/api/capabilities` matches `PROGRESS.md` §2 |
| P1 | Review and merge PR #3 (separate go), then confirm the Pages deploy and the Render auto-deploy succeed | Owner (go), Claude (verify) | Headers visible on the live server (`curl -I`); demo and server both load; `docs/screenshots/2026-12-21-ux/after/` match live |
| P1 | Add the two backup secrets on GitHub (`BACKUP_DATABASE_URL`, `BACKUP_PASSPHRASE`) | Owner | Nightly backup run succeeds and uploads an encrypted artefact |
| P1 | Full real-device session (SMS link, camera, Claude reading a real router, Human help, agent takeover with live video) on iPhone and Android, Wi-Fi and 4G | Owner + Claude | Device results table filled in `TEAM-TESTING.md`; no blocking defect open |
| P2 | 30–50 labelled router photos, run `npm run eval:photos`, record accuracy | Owner (photos), Claude (report) | Report committed under `docs/`; accuracy figure quoted with sample size |
| P2 | Enter the n8n line-test URL and secret on Platform → Integrations; one signed call lands in n8n | Owner | n8n execution log shows the signed call accepted |
| P3 | Streaming voice with barge-in; boiler and home-damage flows; flow step editor; monthly usage report; SSO | Claude, after P1 | Per `LAUNCH-PLAN.md` |

**Known problems and risks:** server offline (no real testing possible); hosted CI, uptime monitoring and nightly backups are all off, so `main` is protected only by local checks; single Render instance; voice is turn-based; only the Router v3 flow is tuned; catalogue figures on the platform pages could be mistaken for live data; disk space on this build container was tight during screenshot work (housekeeping only).

## 4. Owner input required

All decisions below need an explicit message. Silence is not approval.

| Ref | Question | Options | Recommendation | Cost / impact | Blocked | Required action and evidence |
|---|---|---|---|---|---|---|
| VIS-DEC-01 | Pay the Render invoice and resume, or move to the free plan? | A. Settle invoice, click Resume (Starter $7/month). B. Create free-plan service in Frankfurt, point env vars at it, retire Oregon. | B while building (owner's 16 Nov decision), A once real customers start | A: $7/month, immediate. B: £0, ~1 hour, cold starts of ~1 min | All real testing, device session, photo eval against live, go-live | Render dashboard: Billing, then Resume; or new service. Evidence: `/api/health` 200 |
| VIS-DEC-02 | Fix GitHub Actions billing? | Pay/raise spending limit on the GitHub account | Yes; nothing hosted runs without it | GitHub free tier is £0 for public repos; the lock is at account level | PR #3 CI, uptime, production check, nightly backup, Pages deploy on next merge | GitHub Settings → Billing. Evidence: re-run of run 51156653061 starts |
| VIS-DEC-03 | Merge PR #3? | Merge after review; request changes; leave as draft | Merge after CI is green and the owner has looked at the before/after screenshots | No cost; changes every customer-facing state and adds headers; static demo redeploys | Design system adoption, later UI work | Comment "merge go" on PR #3 or in chat. Evidence: merge commit on `main` |
| VIS-DEC-04 | Add backup secrets? | Add `BACKUP_DATABASE_URL` and `BACKUP_PASSPHRASE` as GitHub repository secrets | Yes, same day as VIS-DEC-02 | £0 | Nightly backups | GitHub Settings → Secrets. Evidence: successful backup run |
| VIS-DEC-05 | Close stale PRs #1 and #2? | Close both; or merge #2 docs | Close #1; review #2 then close or merge | None | Clean PR list | Owner action on GitHub |
| VIS-DEC-06 | Issue a scoped Console key for VIS so handoffs sync to HQ? | Issue per CONSOLE-KEY guidance in erudience.ai (record_activity, request_decision, VIS project read); or keep GitHub-only handoffs | Issue once Console connectivity is fixed; GitHub handoff is sufficient meanwhile | None | HQ sync of this handoff | Owner issues key into the session environment; never in chat |

## 5. Technical and operational details

- **Hosting:** Render web service (Docker, Starter, Oregon, 1 GB disk at `/data`, health check `/api/health`), suspended. GitHub Pages for the static demo. Supabase Postgres (Frankfurt, free tier), schema `visual_assist`, RLS on.
- **AI:** Anthropic Claude via `@anthropic-ai/sdk`; model set by `VISUAL_ASSIST_MODEL`; about 3–5p per session including voice (owner estimate in `SYSTEM-AND-PRODUCT.md` §7, not a measured figure). ElevenLabs for voice and transcription, Deepgram optional.
- **Usage and limits:** no live traffic since 2026-11-13; no spend from this session. Current plans and costs: `SYSTEM-AND-PRODUCT.md` §7.
- **Security and auth:** 5 roles with client isolation; signed session cookies (`AUTH_SECRET`); OIDC SSO built and dormant; connector secrets encrypted at rest; PII redaction and audit trail; response security headers (HSTS, nosniff, SAMEORIGIN, referrer policy, permissions policy for camera and microphone) added in PR #3 for the server edition only. No secrets in the repository.
- **Testing:** `npm test` 526 passed, 1 skipped (needs live Postgres); `npm run typecheck`, `npm run lint`, `npm run build` (~30 s) and `npm run build:static` (~27 s) pass on `fb6af50` locally; server browser tests 21 pass across 9 spec files; static browser tests 14/14. Hosted CI has not run since 2026-12-20.
- **Monitoring and backups:** Uptime (every 15 min), Production check (daily) and Nightly database backup workflows exist but are **disabled** until billing is fixed; the backup also needs its two secrets. Logs via Render (readable by Claude through the Render connector).
- **Deployment:** auto-deploy from `main` to Render; Pages deploy on push to `main`. Checklists: `DEPLOYMENT.md`, `GO-LIVE.md`, `PRODUCTION-READINESS.md` §6.
- **Technical debt:** streaming voice; catalogue figures on platform pages; single instance; static edition cannot set headers; some legacy hand-styled components outside the customer flow not yet moved to `components/ui/`.

## 6. Permanent records and evidence

- This file: `docs/HANDOFF.md` (first version, branch `claude/pensive-noether-22wtgv`).
- PR #3: https://github.com/bishal-paul-git/aiuk-visual-assist/pull/3 — commits `5f6b90a` (design system and states) and `fb6af50` (workflow note).
- Build log and status: `docs/PROGRESS.md` (entries 2026-12-21 and 2026-12-22).
- Design and state matrix: `docs/DESIGN-SYSTEM.md`. Screenshots: `docs/screenshots/2026-12-21-ux/{before,after}/`.
- Render service: dashboard.render.com/web/srv-db9smim1egvs738g46sg (suspended, billing).
- CI run showing the billing lock: github.com/bishal-paul-git/aiuk-visual-assist/actions/runs/51156653061.

## 7. Erudience HQ synchronisation

**Status: pending.** The scoped Console MCP server configured for this session (`erudience-bishal-uk`) failed to connect (HTTP 405) and no Console key or VIS grant was issued to this session, so identity, project mapping and permissions could not be verified and nothing was written. No raw SQL, D1 token or bypass was used, per the handoff specification in erudience.ai PR #131.

Paste-ready Console record (project VIS):

- **record_activity:** `ref: VIS-HANDOFF-2026-12-22` — "Handoff written to docs/HANDOFF.md on branch claude/pensive-noether-22wtgv (fb6af50), PR #3 draft. Server suspended (Render billing), CI blocked (GitHub billing), three scheduled workflows disabled at owner request. Status: Review." Evidence: PR #3 URL.
- **request_decision** (one per row of §4): refs VIS-DEC-01 … VIS-DEC-06, idempotency key = ref.
- Task VIS-UX-01 (design system and production states): status **Review**, not Verified.
