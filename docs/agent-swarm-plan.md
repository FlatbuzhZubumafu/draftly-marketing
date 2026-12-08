# Draftly agent swarm: architecture and first build

## Context

Draftly today is a self-serve AI blog writer with 0 paying customers. The idea is to reposition it as a set of background SEO / AI-optimization agents built around the copywriter, sold on credits and tiers. The customer either approves suggestions in the app or lets their own Claude drive it over MCP.

Decisions made:
- **Buyer:** self-serve small businesses.
- **First build:** 4 agents, plus the approval inbox and weekly report.
- **Link outreach:** sends from the customer's own Gmail, only after they approve each batch. Built in phase 3, not the first build.

Known risk: self-serve small businesses are the audience that hasn't converted so far, and more agents don't fix distribution. Two things in this plan address that: the free one-time audit as the new signup hook, and running the swarm on draftly.blog itself as customer zero, so there is a public result to show.

## Recommendation in short

- **Infrastructure:** stay on the current Supabase stack and add an agent layer. Do not adopt an agent framework or a new orchestration service.
- **Shape:** each "agent" is a scheduled job type with a fixed pipeline of code steps and model calls. Agents don't talk to each other. They read and write shared tables (findings, suggestions), and a code dispatcher decides what runs.
- **Count:** 9 named agents in the full product, 4 in the first build. More than about 9 becomes hard for a small business owner to understand and hard to price.

## What already exists (reuse, don't rebuild)

Confirmed in the production database and function list (project `oejdjmpgxqtnakoamsjh`):

| Need | Already there |
|---|---|
| Job queue with retries and locks | `generation_jobs` (`kind`, `stage`, `state`, `attempts`, `locked_until`, `follow_up`, `reservation_id`) and the `monitor-stuck-generations` cron |
| Credit metering | `credit_reservations` (reserve, then settle), `credit_transactions`, `credit_costs` (`measured_cost_usd`, `target_margin`), `release_expired_reservations()` |
| Model cost tracking and spend caps | `llm_calls` (cost, credits, purpose per call), `llm_budget_settings` |
| Scheduler | `pg_cron` + `pg_net` calling edge functions; `process-content-schedules` every 15 min; `content_schedules` |
| Run history | `automation_execution_logs`, `stage_execution_logs` |
| Customer's Claude as the interface | `mcp` edge function, 20 tools, OAuth |
| Apply changes safely | `wordpress-auto-mode` (Safe / Full levels, revertible revisions), 6 publish functions |
| Site data | `site_pages` (crawled daily), `sync-google-data` (Analytics and Search Console), DataForSEO calls with a 30-day cache |
| Reports | `send-automation-digest`, `send-wordpress-auto-mode-digest` |

Agent logic already written elsewhere:
- `draftly-marketing/lib/tools/checks/`: `ai-visibility.ts`, `blog-seo.ts`, `eeat.ts`, `content-refresh.ts` (rule-based, no model cost), plus the safe fetcher in `lib/tools/fetcher.ts` and `ssrf.ts`.
- `draftly/supabase/functions/run-audit/index.ts`: `scorePage`, `generateFixes`, `verifyCompletedFixes`, `detectCitations` (asks ChatGPT search and Perplexity, records who gets cited).
- `draftly/supabase/functions/crawl-domain/index.ts`: resumable chunked crawl.

## What to add

New tables (one migration set):
- `agent_settings`: per website and agent: on/off, cadence, autonomy level (suggest only / apply safe changes / full auto), monthly credit cap.
- `agent_runs`: one row per run: agent, site, trigger (schedule, manual, MCP), status, credits reserved and settled, summary. Replaces the two existing log tables for new agents.
- `findings`: what agents observed (issue, page, evidence, severity, first and last seen). The shared memory other agents read.
- `suggestions`: the approval inbox. Type, target page, proposed change, evidence, expected effect, credits to apply, status (pending / approved / applied / dismissed / expired), which run created it.
- `tracked_prompts` and `citation_checks`: the questions a site wants to be the answer to, and each weekly result per AI engine (cited or not, position, competitors cited).

New functions:
- `agent-dispatch` (cron, every 15 min): finds due `agent_settings`, checks the plan and credit cap, reserves credits, enqueues a `generation_jobs` row with a new `kind`. Extends the pattern in `process-content-schedules`.
- One worker function per agent, working in chunks and re-enqueuing itself via `follow_up` so nothing depends on edge-function time limits.
- `suggestions` function: approve, dismiss, apply. Apply routes to the existing publish / WordPress auto-mode code.

MCP additions (in the existing `mcp` function): `list_suggestions`, `approve_suggestion`, `dismiss_suggestion`, `get_agent_status`, `run_agent`, `get_visibility_report`.

App UI: an Inbox page (pending suggestions grouped by agent, approve one or all), an Agents page (toggle, cadence, autonomy, credit cap, last run), and a visibility chart.

## The agents

First build (4):

| Agent | Runs | Does | Built from |
|---|---|---|---|
| **Copywriter** (the core) | On demand and on schedule | Writes and rewrites in the brand voice, then runs the anti-AI audit pass before anything is saved | Existing writing pipeline, `detect-ai`, `editor-run` |
| **Researcher** | Weekly | Finds topics from search demand, Search Console gaps and competitor keywords; files them as suggestions with a brief | `run-topic-discovery`, `generate-topic-suggestions`, DataForSEO tools, `sync-google-data` |
| **Site Auditor** | Weekly | Technical SEO, AI-crawler access, schema, E-E-A-T and stale-content checks across `site_pages`; files fixes; re-checks applied fixes | Marketing-site checkers and `run-audit` scoring, ported to the app's `_shared/` |
| **AI Visibility Tracker** | Weekly | Asks ChatGPT, Perplexity and Gemini each tracked prompt; records whether the site is cited and who is instead; feeds the Researcher | `detectCitations` from the prototype |

Plus the **weekly report** email (what ran, what changed, what's waiting), extending `send-automation-digest`.

Later phases (5 more):

| Phase | Agent | Notes |
|---|---|---|
| 2 | **Refresher** | Monthly; updates old posts. Mostly exists as `wordpress-auto-mode` and `run-content-trim-review`; needs wiring into the inbox. |
| 2 | **Graphic Designer** | Per post; charts, diagrams and branded images. Extends `generate-content-images`. |
| 3 | **Link Scout** | Monthly; finds link prospects (competitor links, unlinked mentions, directories), drafts pitches, sends from the customer's Gmail after batch approval. Needs a Gmail send scope (Google verification takes weeks), daily caps, unsubscribe handling. |
| 3 | **Design Critic** | Monthly; screenshots key pages and flags generic AI-design patterns. Needs a hosted screenshot service, since edge functions can't run a browser. Suggest-only: Draftly can't edit most customers' themes. |
| 4 | **Strategist** | Monthly; reads findings and visibility trends and sets next month's priorities for the other agents. Only worth building once there is data to plan from. |

## Credits and tiers

- Every run reserves credits up front and settles actual use, using the existing reservation flow. Per-agent monthly caps stop a background agent from draining a plan.
- Rule-based runs (most of the Site Auditor) cost little or nothing. Citation checks and keyword data have real per-call costs and must be priced from measured cost via `credit_costs.measured_cost_usd` and `target_margin`.
- Tiers gate which agents run, how often, and how much autonomy:

| Plan | Agents | Autonomy |
|---|---|---|
| Free | One-time site audit and visibility snapshot, 1 post | View only |
| Solopreneur $29 | Copywriter, Researcher, Site Auditor weekly | Suggest only |
| Growth $69 | + Visibility Tracker, Refresher, Designer | Apply safe changes |
| Autopilot $100 | + Link Scout, Design Critic, Strategist | Full auto where supported |

- Open pricing question: the full swarm's running cost per site isn't known yet. Measure it on draftly.blog for a month before fixing Autopilot at $100; it may need to be higher.

## Keywords to build the product around

US monthly searches from Ahrefs, 2026-12-08. KD is keyword difficulty (0–100). CPC is what advertisers pay per click, a rough sign of buyer value. Search results pages were not inspected, so intent is inferred from the wording.

**Lead with: "AI SEO agent" / SEO automation.** It matches the swarm exactly, difficulty is low, and nobody owns it yet.

| Keyword | Searches | KD | CPC |
|---|---|---|---|
| seo automation | 1,700 | 14 | $9 |
| automated seo | 1,100 | 16 | $9 |
| seo ai agent | 900 | 14 | $0.70 |
| seo agent | 800 | 7 | $0.60 |
| ai seo agent | 700 | 22 | $6 |
| ai agents for seo | 350 | 27 | $8 |
| seo autopilot | 350 | 2 | $6 |
| ai seo agents | 200 | n/a | $6 |
| agentic seo | 150 | 4 | $6 |

**The outcome to sell: AI visibility.** This is the largest commercial cluster and the highest CPCs, but too competitive to rank for at Domain Rating 3.6. Use it as the product's promise and the free audit's name; expect rankings later.

| Keyword | Searches | KD | CPC |
|---|---|---|---|
| ai search visibility | 6,000 | 42 | $13 |
| ai visibility | 4,900 | 38 | $15 |
| ai search optimization | 4,800 | 43 | $2.50 |
| ai visibility tool / tools | 3,800 / 1,800 | 41 / 45 | $1 |
| llm optimization | 3,200 (rising) | 32 | $8 |
| ai visibility checker | 1,600 | 47 | $12 |
| llm seo | 1,500 | 22 | $9 |
| llm visibility | 1,500 | 37 | $12 |

**Easy content wins** (one good page each; these also feed the Researcher's first topics for draftly.blog):

| Keyword | Searches | KD |
|---|---|---|
| ai brand monitoring | 1,600 | 7 |
| chatgpt seo | 1,000 | 12 |
| how to rank in chatgpt | 1,000 (rising) | 5 |
| claude seo | 1,000 | 19 |
| how to get cited by chatgpt | 400 | 2 |
| perplexity seo | 250 | 3 |
| ai link building | 250 | 5 |
| llm seo tools | 200 | 4 |
| chatgpt rank tracker | 200 | 6 |
| seo mcp / seo mcp server / mcp for seo | 200 / 150 / 100 | 12–15 |
| claude code seo | 150 (rising) | n/a |

**Tool-list pages worth one page each:** generative engine optimization tools (2,100, KD 27, $15), answer engine optimization tools (1,300, KD 20), aeo tools (800, KD 29).

**Buyer-side terms for the small-business audience:** small business seo services (6,200, KD 19, $11), seo for small business (3,000, KD 35, $9).

**Avoid as the core:**
- "ai humanizer" (438,000, KD 83, $0.50): enormous but unwinnable, and mostly students. Keep the humanizer as a feature, not the positioning.
- "generative engine optimization" (KD 82) and "answer engine optimization" (KD 48) as head terms.
- "swarm" and "harness": "seo harness" has no measurable search demand. Fine as internal names, not as the category.

**Naming consequence:** describe the product as "AI SEO agents for small business" that "grow your AI visibility". Even KD 10–20 terms need some real links, so the directory and wordpress.org listings from the earlier review still apply.

## Build order

0. Attach the real app repo (`draftly.blog`) to the session and confirm the `_shared/` files and the `generation_jobs` worker pattern match this plan. Work on a Supabase branch, not production.
1. Migrations for the five new tables; `agent-dispatch`; `agent_runs` logging.
2. Site Auditor (port the checkers; cheapest, proves the queue and inbox end to end).
3. Suggestions function, Inbox and Agents pages.
4. AI Visibility Tracker and `tracked_prompts` setup during onboarding.
5. Researcher wired to file suggestions; Copywriter triggered by approved topic suggestions.
6. MCP tools and the weekly report.
7. Marketing site: reposition the homepage and pricing around "AI SEO agents" and AI visibility; make the free AI visibility audit the main call to action (`draftly-marketing`: `lib/pricing.ts`, `lib/features.ts`, `lib/mcp.ts`, homepage). Add an `/ai-seo-agent` page, an `/seo-automation` page, and one page per "easy content win" keyword above.
8. Turn it on for draftly.blog as the first site and record a month of costs and results.

## Verification

- On a Supabase branch: enable each agent for a test site, confirm the dispatcher enqueues a job, the worker finishes, credits reserved equal credits settled or released, and `agent_runs` shows the result.
- Force a failure mid-run and confirm retry, then release of the reservation.
- Hit the per-agent credit cap and confirm the next run is skipped, not charged.
- Approve a suggestion in the Inbox and through `approve_suggestion` over MCP; confirm the change lands on a test WordPress site and can be reverted.
- Run the Tracker against draftly.blog and check the results match a manual check in ChatGPT and Perplexity.
- Existing unit tests for the ported checkers (`draftly-marketing/lib/tools/__tests__`) pass in their new location.

## Status and next steps (2026-12-08)

Plan approved. Nothing is built yet.

Blocked: the app repo (`FlatbuzhZubumafu/draftly.blog`) was not attached to the planning session, and almost all of the first build lives there. This document sits in `draftly-marketing` only because that was the repo available.

To start:
1. Open a session that includes `draftly.blog` (and `draftly-marketing` for step 7), or allow the repo to be attached.
2. Confirm the `_shared/` files and the `generation_jobs` worker pattern match the "What already exists" section. That section was read from the production database and function list, not from the app's source.
3. Create a Supabase branch and begin build order step 1.

Still open:
- Autopilot price once a month of real running costs is measured on draftly.blog.
- Whether to publish the `/ai-seo-agent` and `/seo-automation` pages before the agents exist (with a free AI visibility audit as the call to action) or after.
- Rotate the keys committed in `Agency-SEO-Engine/config.js` (OpenAI, Gemini, WordPress app password).

Baseline to measure against (2026-12-08): 0 paying customers, 23 real signups all time, about 8 Google clicks since August, 2 AI citations, Domain Rating 3.6.
