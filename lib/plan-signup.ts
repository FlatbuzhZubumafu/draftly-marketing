// Signup links for the plan cards on /pricing and the homepage (components/PricingPlans.tsx).
//
// The app reads `?plan=` on its signup page (draftly.blog repo, src/lib/planIntent.ts PURCHASABLE):
// the page says it will take the visitor to secure checkout for that plan, keeps the choice through
// signup and email confirmation, then opens Stripe Checkout. A link without it starts the free flow,
// so a visitor who picked Growth would have to find Billing on their own.
//
// An explicit map, not plan.name.toLowerCase(): the app ignores a plan id it doesn't sell, so a
// renamed card would quietly drop the plan again. lib/tools/__tests__/plan-signup.test.ts checks
// that every paid plan in lib/pricing.ts PLANS is in this map.
//
// TODO: move this to a `tier` field on PLANS in lib/pricing.ts once the Shopify wording change to
// that file has merged (it is a Shopify build file for now).

/** The app's ids for the main paid plans. They are sold monthly only, so no `interval` is sent. */
export type PlanSignupTier = "solopreneur" | "growth" | "autopilot";

/** Plan card name (lib/pricing.ts PLANS) to the app's plan id. Free has no entry. */
export const PLAN_SIGNUP_TIERS: Readonly<Record<string, PlanSignupTier>> = {
  Solopreneur: "solopreneur",
  Growth: "growth",
  Autopilot: "autopilot",
};

/** The app's plan id for a card, or null for Free and for any name not in the map. */
export function planSignupTier(planName: string): PlanSignupTier | null {
  return Object.hasOwn(PLAN_SIGNUP_TIERS, planName) ? PLAN_SIGNUP_TIERS[planName] : null;
}

/**
 * The signup link for a plan card: `registerUrl` with `plan=<id>` added for a paid plan, joined
 * with `?` or `&` and kept before any `#hash`. Free, and any name not in the map, get `registerUrl`
 * unchanged.
 */
export function planSignupUrl(registerUrl: string, planName: string): string {
  const tier = planSignupTier(planName);
  if (!tier) return registerUrl;
  const hashAt = registerUrl.indexOf("#");
  const base = hashAt === -1 ? registerUrl : registerUrl.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : registerUrl.slice(hashAt);
  const joiner = !base.includes("?") ? "?" : base.endsWith("?") || base.endsWith("&") ? "" : "&";
  return `${base}${joiner}plan=${tier}${hash}`;
}
