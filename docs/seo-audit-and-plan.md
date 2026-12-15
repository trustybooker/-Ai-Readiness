# AI Kollege — SEO Audit & Plan

Date: 2026-12-15. Applied the SEO-BOSS playbook to the live site, adapted for a
software/training site (not a local-Maps trade). This records what was checked, what
shipped this pass, and what only the owner can do (connected accounts).

## Scorecard (before this pass)

| Area | State | Notes |
|------|-------|-------|
| Technical | Strong | Static HTML, one canonical/page (https, www), honest sitemap, HSTS, CSP, mobile-safe, fast. Enforced by CI. |
| On-page | Good | Server-rendered title/meta/H1 on every page; 24 answer guides; titles mostly keyword-led. |
| Schema | Partial → improved | Home had Organization/WebSite/ProfessionalService/FAQPage. Courses + guides were thin. Fixed this pass. |
| AI-readiness | Good → improved | llms.txt present; robots now explicitly welcomes AI crawlers. |
| Content | Strong | Free tools (score, checklist, WhatsApp Reply Builder) + 24 question-led guides. |
| Authority/off-site | Not started | Directory listings, local/partner links — owner work (below). |
| Measurement | Not connected | Needs the owner's Search Console / Bing / analytics. |

## Shipped this pass (on-site, deployed)

1. **robots.txt** — explicit `Allow` for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot,
   Claude-Web, PerplexityBot, Google-Extended (they read and cite pages); `Disallow: /api/`
   and `/.netlify/`; sitemap kept. The site now clearly welcomes AI answer engines.
2. **llms.txt** — added the free WhatsApp Reply Builder and four more guide URLs so AI
   engines surface the full offering.
3. **courses.html schema** — upgraded the bare ItemList to typed **Course** (Starter,
   Job & Productivity, Lab) and **Service** (Business Audit, Team Sprint, Implementation)
   objects with descriptions and provider. No prices added — they are not shown on that
   page, and schema must match what is visible.
4. **BreadcrumbList schema on all 24 answer guides** — Home → Answers → guide, so Google
   can show breadcrumbs and better understand the hub-and-spoke structure.

All five production validators pass; JSON-LD validated.

## Owner-only actions (need your accounts — I cannot do these from code)

**Do first (free, high impact):**
1. **Google Search Console** — add `https://www.aikollege.com`, submit `sitemap.xml`,
   and watch Pages (indexed vs not) + Performance. This is the "before" measurement.
2. **Bing Webmaster Tools** — import from GSC, submit the sitemap (Bing also feeds
   ChatGPT/Copilot).
3. **PageSpeed Insights** — run the home page + top 3 pages (mobile); aim LCP < 2.5s.
4. **Rich Results Test** — paste the home, a course, and an answer URL to confirm the new
   schema is eligible.
5. **Google Business Profile** — only if you want local/Maps visibility; otherwise skip
   (AI Kollege is a software/training brand, not a local trade).

**Directories & AI listings (consistent name + one-line description everywhere):**
- Software/AI: Product Hunt, AlternativeTo, SaaSHub, G2/Capterra (if you want reviews).
- Brand: LinkedIn company page, Crunchbase, and a consistent bio everywhere — AI engines
  learn your brand from these.

## 30 / 60 / 90 day plan

- **30:** Connect GSC + Bing, submit sitemaps, fix anything PageSpeed flags, publish 2
  guides/week, post daily (content pack), collect 3–5 real testimonials for the homepage.
- **60:** Add a "related guides" block to each guide (interlinking → no orphans), build
  1 comparison/question page/month, pursue 3–5 directory/brand listings.
- **90:** Re-measure in GSC (clicks, impressions, position, indexed pages); refresh the
  top 10 pages (new numbers, updated dates); double down on whatever earned clicks.

## Rules kept (from the playbook)

No invented reviews/stats, schema matches visible content, one batched change set to
measure in 2–4 weeks, no bought links, no mass-produced thin pages, no ranking promises.
