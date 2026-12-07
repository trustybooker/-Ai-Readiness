# AI Kollege — Usability & Readiness Audit

Date: 2026-12-07. Audited against the live `release/ai-kollege-launch` code, in a real
Chromium browser plus the five production validators. This records what was actually
checked, not claims.

## Verdict

**The app is complete, real, and usable — no mockups, demos, placeholders, or empty
promises in user-facing content.** Every page loads and works; every offer has a real
path; the free tool now has an optional AI polish with a safe fallback. The only items
left are owner-side live confirmations and optional self-serve links (below), which no
code change from here can complete.

## Page audit (automated, headless Chromium)

**41 public pages audited — all clean.** For every page:
- HTTP 200, exactly one `<h1>`, valid canonical.
- Zero JavaScript errors (beyond expected blocked-network noise offline).
- No horizontal overflow at 390px (mobile-safe).
- Every `<img>` has alt text.

Pages covered: homepage, courses, answers + all 24 answer guides, booking, checklist,
checklist-start, lab, content-engine, badge, refunds, privacy, thanks,
purchase-success, verify, 404, and the new whatsapp-reply-builder.

## Interaction audit (real clicks)

| Flow | Result |
|------|--------|
| Free AI Readiness Score (7-question quiz) | Completes; shows a score and a recommended path |
| AI Starter Pass ($59) | Button wired to a **live Stripe** checkout link |
| AI Job & Productivity Pass ($197) | Button wired to a **live Stripe** checkout link |
| Business AI Readiness Audit ($497) | Routes to **booking** ("Book audit review") — book-first by design |
| Team Training Sprint ($1,500+) | Routes to **booking** ("Request team training") |
| AI Implementation Support | Routes to **booking** ("Discuss implementation") |
| Booking | Opens your Google Calendar scheduling link |
| Booking form | Present, 6 required fields, first-party capture with email fallback |
| WhatsApp Reply Builder | Generates a reply; optional AI polish with graceful fallback |

## "No mockups / placeholders / promises" scan

A targeted scan for `coming soon`, `lorem ipsum`, `mockup`, `demo mode`, `TODO`,
`TBD`, `example.com`, `dummy`, `[insert…]`, fake numbers, etc. found **no real
placeholder content**. The only matches were legitimate:
- `you@example.com` — the standard email-field placeholder hint.
- `AIK-XXXXXXXXXXXX` — the certificate-code format hint on verify.html (matches its
  input `pattern`).
- `test@…` — inside `scripts/live-lead-test.mjs`, a test tool that never ships to users.

The validators also permanently block placeholder language, fake guarantees, non-www
origins, and committed secrets, so regressions fail CI.

## Offer readiness — honest status

- **Free score, Starter Pass, Job & Productivity Pass:** fully self-serve and live.
- **Business Audit, Team Sprint, Implementation:** intentionally book-first (a human
  scopes the work before money moves). These are *ready as booking offers*, not broken.
  To make any of them self-serve, the owner pastes a Stripe Payment Link into
  `assets/site-config.js` (that requires the **AI Kollege** Stripe account, which is not
  connected to this workspace, so only the owner can do it). Paths: `businessAiReadinessAudit`,
  `teamTrainingDeposit`, `implementationReviewDeposit`.
- **Paid-pass content** exists (`course/*.md`) and is delivered through the
  Stripe-entitled learner functions — not placeholder pages.

## Owner-only items (cannot be completed from code)

1. **Two live confirmations** (only you can do these on the live domain): submit the
   booking form once and confirm the lead arrives; run one real Stripe purchase of the
   $59 pass end-to-end.
2. **Optional self-serve links** for the high-tier offers (above).
3. **AI reply polish** uses `ANTHROPIC_API_KEY` (already set for the secretary). If it
   is ever unset or rate-limited, the tool silently falls back to templates — it cannot
   break. A one-click live smoke test is recommended after deploy.

## Playbook

The growth playbook lives at `docs/growth-playbook-whatsapp-smb.md`, and a ready-to-post
pack at `docs/whatsapp-social-content-pack.md`. This audit confirms the product side is
ready to execute that plan.
