// Mirrors the app's source of truth: src/config/pricing.ts, the credit_costs table
// and model_catalog in the draftly.blog repo. Change those first, then this.
//
// PLANS is the one place a plan's name is written. Pages, JSON-LD offers, llms.txt, the MCP tool
// list (lib/mcp.ts) and the signup links (lib/plan-signup.ts) read the name from here and find a
// plan by its tier, so renaming a plan is one line. The $100 plan is "Auto-AI" (was "Autopilot",
// Preston 2026-12-28); its tier id stays "autopilot", as in the app.
//
// Imports only files with no imports of their own, with the .ts extension, so node --test can
// load this file (lib/mcp.ts, lib/plan-signup.ts and the tests import it).
import { APP_MODEL_COUNT } from "./app-models.ts";
import { AUTO_AI_PLAN_LINE, AUTOPILOT_LIMITS } from "./automation.ts";
import { ONE_CLICK_CMS } from "./publishing.ts";

/**
 * The app's id for each main plan (subscription_plans.name and the tier in src/config/pricing.ts).
 * An identifier, never shown: the signup links send it as `?plan=` (lib/plan-signup.ts).
 */
export type PlanTier = "free" | "solopreneur" | "growth" | "autopilot";

export type Plan = {
  tier: PlanTier;
  /** The plan's name as people read it. */
  name: string;
  price: number;
  credits: string;
  posts: string;
  /** People who can sign in to the account, owner included. null = unlimited. Mirrors subscription_plans.seat_limit in the app. */
  seats: number | null;
  pitch: string;
  includesFrom?: string;
  features: string[];
  highlight?: string;
};

export const PLANS: Plan[] = [
  {
    tier: "free",
    name: "Free",
    price: 0,
    credits: "1,000 credits a month for checks, topic ideas and thumbnails",
    posts: "1 free blog post",
    seats: 1,
    pitch: "Try Draftly on your own site first.",
    features: [
      "One full blog post",
      "Brand voice from your website",
      `One-click publishing to ${ONE_CLICK_CMS.length} platforms`,
      "Google Analytics and Search Console reports",
    ],
  },
  {
    tier: "solopreneur",
    name: "Solopreneur",
    price: 29,
    credits: "10,000 credits a month",
    posts: "About 66 posts a month",
    seats: 2,
    pitch: "One blog, a new post every week.",
    includesFrom: "Free",
    features: [
      `${APP_MODEL_COUNT} AI models to choose from`,
      "AI images inside your posts",
      "Import your own keywords and brand docs",
      "Keyword data, 40 lookups a month",
    ],
  },
  {
    tier: "growth",
    name: "Growth",
    price: 69,
    credits: "35,000 credits a month",
    posts: "About 233 posts a month",
    seats: 5,
    pitch: "Teams and agencies posting most days.",
    includesFrom: "Solopreneur",
    features: [
      "Live Google results and competitor data",
      "Email alerts when posts are ready",
    ],
    highlight: "Lowest cost per post",
  },
  {
    tier: "autopilot",
    name: "Auto-AI",
    price: 100,
    credits: "50,000 credits a month",
    // Credit capacity, not a publishing promise: live automatic posts are capped far
    // lower (lib/automation.ts AUTOPILOT_LIMITS). Keep the word "credits" in this line.
    posts: "Credits for about 333 posts a month",
    seats: null,
    pitch: "Draftly picks the topics and writes the posts for you.",
    includesFrom: "Growth",
    features: [
      AUTO_AI_PLAN_LINE,
      `Auto-publish to WordPress once Search Console is connected, starting at ${AUTOPILOT_LIMITS.startPerWeek} post a week`,
      "Every SEO dataset, including backlinks",
    ],
  },
];

/**
 * The plan comparison table on /pricing: where the details trimmed from the cards live.
 * One value per plan, in PLANS order. true = included, false = not included.
 */
export const COMPARE_ROWS: { label: string; values: (string | boolean)[] }[] = [
  { label: "Posts your credits cover a month", values: ["1", "About 66", "About 233", "About 333"] },
  { label: "Credits a month", values: ["1,000", "10,000", "35,000", "50,000"] },
  { label: "Team members", values: PLANS.map((p) => String(p.seats ?? "Unlimited")) },
  { label: "AI models", values: ["Claude Haiku 5.5", `All ${APP_MODEL_COUNT}`, `All ${APP_MODEL_COUNT}`, `All ${APP_MODEL_COUNT}`] },
  { label: "Brand voice from your site", values: [true, true, true, true] },
  { label: `One-click publishing to ${ONE_CLICK_CMS.join(", ")}`, values: [true, true, true, true] },
  // No store can connect to Shopify right now; the copy-and-paste window gives each field (lib/publishing.ts).
  { label: "Shopify: each field ready to copy and paste (a Shopify app is on the way)", values: [true, true, true, true] },
  { label: "Google Analytics and Search Console reports", values: [true, true, true, true] },
  { label: "Write with your own AI (Claude, ChatGPT, Cursor, Claude Code)", values: ["Your 1 free post", true, true, true] },
  { label: "Outlines and topic refreshes", values: ["Topic refreshes on credits", "Free", "Free", "Free"] },
  { label: "Import your own keyword lists", values: [false, true, true, true] },
  { label: "Upload brand docs (PDF, Word, text)", values: [false, true, true, true] },
  { label: "AI images inside posts", values: ["Thumbnail on your free post", "53 credits each", "53 credits each", "53 credits each"] },
  { label: "SEO data calls a month", values: [false, "40, keyword data", "150, plus live Google and domain data", "300, every dataset"] },
  { label: "Email alerts when posts are ready", values: [false, false, true, true] },
  { label: "Posting schedules you turn on", values: [false, false, false, true] },
  {
    label: "Live auto-publishing to WordPress (needs Search Console)",
    values: [false, false, false, `From ${AUTOPILOT_LIMITS.startPerWeek} a week, never over ${AUTOPILOT_LIMITS.maxPerWeek} a week or ${AUTOPILOT_LIMITS.maxPerDay} a day`],
  },
  { label: "Weekly digest email", values: [false, false, false, true] },
];

/** "1 / 2 / 5 / Unlimited", in plan order. */
export const teamMembersList = () => PLANS.map((p) => p.seats ?? "Unlimited").join(" / ");

/**
 * Team seats (app: subscription_plans.seat_limit). The owner counts as one,
 * everyone shares the plan's credits, and there is no per-seat price or seat add-on.
 */
export const TEAM_NOTE =
  "Team members means people who can sign in to your account, you included. Everyone shares the plan's credits. No per-seat charge.";

/**
 * Additional websites. Mirrors supabase/functions/_shared/site-addons.ts in the app
 * (checked 2026-10-15): $29 a month per extra website on Solopreneur, Growth or
 * Auto-AI, each with its own 10,000 monthly credits. Free and the WordPress
 * plugin and Shopify app plans keep one website.
 */
export const SITE_ADDON = { price: 29, credits: "10,000" };

/** The paid plans, cheapest first. */
export const PAID_PLANS = PLANS.filter((p) => p.price > 0);

/** The plan with this tier id. Look plans up by tier, never by name, so a rename can't break the lookup. */
export function planByTier(tier: PlanTier): Plan {
  const plan = PLANS.find((p) => p.tier === tier);
  if (!plan) throw new Error(`lib/pricing.ts PLANS has no plan with tier "${tier}"`);
  return plan;
}

/** "a, b and c" */
export function joinList(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items.join("");
}

/** "$29, $69 and $100", built from PLANS so copy stays in step with the plan cards. */
export const paidPriceList = () => joinList(PAID_PLANS.map((p) => `$${p.price}`));

/** "66, 233 and 333", the approximate monthly post counts of the paid plans. */
export const paidPostCounts = () => joinList(PAID_PLANS.map((p) => p.posts.replace(/\D+/g, "")));

/**
 * First-month offer. Checked against the app on 2026-10-12: stripe-checkout
 * attaches STRIPE_FIRST_MONTH_COUPON (live coupon FIRSTMONTH50, 50% off,
 * duration "once") automatically to a customer's first subscription on
 * Solopreneur, Growth or Auto-AI (_shared/first-month-offer.ts). WordPress
 * plugin plans and credit packs never get it. If the secret is unset, remove this.
 */
export const FIRST_MONTH_OFFER = {
  badge: "First month 50% off any paid plan",
  note: "Taken off automatically at checkout on your first paid subscription.",
};

/**
 * Cancelling: Settings > Billing > Manage subscription opens the Stripe portal,
 * where cancellation is on and takes effect at the end of the paid period.
 * Subscriptions are not refundable (terms section 4), so no money-back promise.
 */
export const CANCEL_NOTE = "Cancel any time from Settings.";
export const BILLING_TERMS_HREF = "/terms-and-conditions#billing-cancellation-and-refunds";
