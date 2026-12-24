// What Autopilot and the WordPress plugin's auto mode really do, written once so
// the pricing cards, feature pages, comparisons and llms.txt all say the same
// thing. No imports, so the unit tests can load it directly.
//
// Checked against the app (draftly.blog repo, origin/main b86299d) on 2026-12-22:
// - Autopilot runs only for a schedule with automation turned on, on the Autopilot
//   plan (_shared/publish-gate.ts AUTOPILOT_TIERS; process-content-schedules).
// - It publishes live only to WordPress (publish-gate.ts LIVE_MODES), and
//   only while Search Console is connected and syncing for the site. Otherwise the
//   velocity governor allows 0 live posts a week and every post is written as a
//   draft for approval (_shared/publish-velocity.ts "no_search_data";
//   _shared/autopilot-run.ts heldLiveModes, noSearchDataNotice).
// - Live posts per website: START_PER_WEEK 1, ABSOLUTE_MAX_PER_WEEK 7,
//   ABSOLUTE_MAX_PER_DAY 2 (publish-velocity.ts VELOCITY, about lines 56-61). The
//   cap rises with earned impressions, or follows the site's own posting pace when
//   it already posts most weeks. The limit counts every new post on the site, by any
//   author (publish-velocity.ts "It counts EVERY new post"; plannedCapacity), so a post
//   the owner publishes by hand uses up that week's room.
// - A failed rule check, a quality-judge flag or a judge that couldn't run turns a
//   live post into a draft (publish-gate.ts "downgrade").
// - Weekly digest: send-automation-digest (pg_cron, Mondays).
// - Auto mode: _shared/wp-auto-mode.ts header and SAFE_RULES; editor-guards.ts
//   fullChangeProblem (Full skips an edit that deletes a sentence, changes a number, or
//   adds a dash, a name, a negation or an absolute claim); gsc-tiers.ts "protect".
// - LIVE_MODES also lists Shopify, but no store can make a new Shopify connection
//   (Shopify stopped that kind of custom app on 2026-01-01) and no website in production
//   has one, so the site names WordPress only (lib/publishing.ts, checked 2026-12-23).
//   The Shopify app now being built saves Autopilot posts as Shopify drafts by default,
//   so even at launch "publishes live to Shopify" needs the store owner to turn it on.
// If the app changes any of these, change this file and the tests in
// lib/tools/__tests__/claims.test.ts and shopify-claims.test.ts.

/** Live automatic posts per website (publish-velocity.ts VELOCITY). */
export const AUTOPILOT_LIMITS = { startPerWeek: 1, maxPerWeek: 7, maxPerDay: 2 } as const;

/** The only platforms Autopilot publishes to live. Every other CMS gets a draft to publish in one click, and Shopify a draft to copy and paste. */
export const AUTOPILOT_LIVE_CMS = ["WordPress"] as const;

const L = AUTOPILOT_LIMITS;

/** For plan cards and comparison cells. */
export const AUTOPILOT_SHORT = "Posting schedules you turn on";

/** How a schedule starts. */
export const AUTOPILOT_SCHEDULE_RULE =
  "Autopilot runs only on the posting schedules you turn on. You set how often it runs and how many posts each run writes.";

/** What has to be true before a post goes live. */
export const AUTOPILOT_LIVE_RULE =
  "It publishes live only to WordPress, and only while Search Console is connected and syncing for that site. Without it, each post is saved as a draft for you to publish.";

/** How many posts may go live. */
export const AUTOPILOT_PACE_RULE = `Live posts start at ${L.startPerWeek} a week per website on most sites. The limit rises with your site's posting history and search results, and never goes above ${L.maxPerWeek} a week or ${L.maxPerDay} a day. The limit counts every new post on the site, including ones you publish yourself.`;

/** What happens to a post that fails a check. */
export const AUTOPILOT_CHECK_RULE = "A post that fails a check is held as a draft for you to review instead of going live.";

/** The whole rule set, in one paragraph. */
export const AUTOPILOT_RULES = [AUTOPILOT_SCHEDULE_RULE, AUTOPILOT_LIVE_RULE, AUTOPILOT_PACE_RULE, AUTOPILOT_CHECK_RULE].join(" ");

/** The Autopilot plan's credits are writing capacity, not a publishing promise. */
export const AUTOPILOT_CREDITS_NOTE = "Post counts are what a plan's credits cover. They are not how many posts Autopilot publishes.";

/** Auto mode in the WordPress plugin: off until someone turns it on. */
export const AUTO_MODE_OPT_IN =
  "Auto mode is off until a WordPress administrator turns it on in the plugin, on a paid plan. Until then nothing changes without your approval.";

/** What auto mode changes once it is on. */
export const AUTO_MODE_DOES =
  "Once it's on, Draftly edits a few published posts at a time at the level you pick. Safe fixes overused AI words, stock phrases, your term rules, em dashes, emoji, exclamation points and heading case, and fills a missing SEO title or description. Full also applies most other sentence edits Optimize suggests. It skips any edit that changes a number or adds a name, a dash, a \"not\" or a word like \"always\".";

/** What auto mode never changes. */
export const AUTO_MODE_DOES_NOT =
  "It never edits pages, never adds links, never deletes a sentence and never rewrites an SEO title or description you already have. Posts that already rank on Google's first page or get clicks only get a missing SEO title or description filled, and so does every post until Search Console is connected and syncing.";

/** Undo. */
export const AUTO_MODE_UNDO = "Every change is a WordPress revision you can revert, one post or a whole run at a time.";

/** The whole auto mode rule set, in one paragraph. */
export const AUTO_MODE_RULES = [AUTO_MODE_OPT_IN, AUTO_MODE_DOES, AUTO_MODE_DOES_NOT, AUTO_MODE_UNDO].join(" ");
