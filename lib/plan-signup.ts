// Signup links for the plan cards on /pricing and the homepage (components/PricingPlans.tsx).
//
// The app reads `?plan=` on its signup page (draftly.blog repo, src/lib/planIntent.ts PURCHASABLE):
// the page says it will take the visitor to secure checkout for that plan, keeps the choice through
// signup and email confirmation, then opens Stripe Checkout. A link without it starts the free flow,
// so a visitor who picked Growth would have to find Billing on their own.
//
// The id sent is the card's tier (lib/pricing.ts PLANS `tier`), never its name, so renaming a plan
// (Autopilot became Auto-AI on 2026-12-28) can't drop the plan from the link: the $100 card still
// sends `plan=autopilot`, the id the app sells. lib/tools/__tests__/plan-signup.test.ts checks that
// every paid plan in PLANS has a tier the app sells.
import type { PlanTier } from "./pricing";

/** The app's ids for the main paid plans. They are sold monthly only, so no `interval` is sent. */
export type PlanSignupTier = Exclude<PlanTier, "free">;

/** The ids the app's signup page sells (planIntent.ts PURCHASABLE). Free has none. */
export const PLAN_SIGNUP_TIERS: readonly PlanSignupTier[] = ["solopreneur", "growth", "autopilot"];

/** The app's plan id for a card's tier, or null for Free and for any id the app doesn't sell. */
export function planSignupTier(tier: string): PlanSignupTier | null {
  return (PLAN_SIGNUP_TIERS as readonly string[]).includes(tier) ? (tier as PlanSignupTier) : null;
}

/**
 * The signup link for a plan card: `registerUrl` with `plan=<tier>` added for a paid plan, joined
 * with `?` or `&` and kept before any `#hash`. Free, and any id the app doesn't sell, get
 * `registerUrl` unchanged.
 */
export function planSignupUrl(registerUrl: string, tier: PlanTier): string {
  const id = planSignupTier(tier);
  if (!id) return registerUrl;
  const hashAt = registerUrl.indexOf("#");
  const base = hashAt === -1 ? registerUrl : registerUrl.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : registerUrl.slice(hashAt);
  const joiner = !base.includes("?") ? "?" : base.endsWith("?") || base.endsWith("&") ? "" : "&";
  return `${base}${joiner}plan=${id}${hash}`;
}
