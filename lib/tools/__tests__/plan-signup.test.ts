import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLAN_SIGNUP_TIERS, planSignupTier, planSignupUrl } from "../../plan-signup.ts";
import { PLANS, type PlanTier } from "../../pricing.ts";

// Signup links from the marketing site into the app (QA 2026-12-23, M4 and M15).

const ROOT = join(import.meta.dirname, "..", "..", "..");
const REGISTER = "https://app.draftly.blog/register";

// Main plans the app's signup page accepts in `?plan=` (draftly.blog repo, src/lib/planIntent.ts
// PURCHASABLE, origin/main 7eaa498). They are sold monthly only; a missing interval means monthly.
const APP_MAIN_PLAN_IDS = ["solopreneur", "growth", "autopilot"];

test("each paid plan card links to signup with its plan id", () => {
  assert.equal(planSignupUrl(REGISTER, "solopreneur"), `${REGISTER}?plan=solopreneur`);
  assert.equal(planSignupUrl(REGISTER, "growth"), `${REGISTER}?plan=growth`);
  assert.equal(planSignupUrl(REGISTER, "autopilot"), `${REGISTER}?plan=autopilot`);
});

// The $100 plan was renamed from Autopilot to Auto-AI (Preston, 2026-12-28). The app still sells it
// as `autopilot`, so the link must not follow the name.
test("the Auto-AI card still sends plan=autopilot", () => {
  const card = PLANS.find((p) => p.price === 100);
  assert.ok(card, "the $100 card");
  assert.equal(card.name, "Auto-AI");
  assert.equal(card.tier, "autopilot");
  assert.equal(planSignupUrl(REGISTER, card.tier), `${REGISTER}?plan=autopilot`);
});

test("Free, and an id the app doesn't sell, keep the plain signup link", () => {
  assert.equal(planSignupUrl(REGISTER, "free"), REGISTER);
  const notSold = (id: string) => id as PlanTier;
  assert.equal(planSignupUrl(REGISTER, notSold("scale")), REGISTER);
  assert.equal(planSignupUrl(REGISTER, notSold("Growth")), REGISTER, "ids match exactly; a plan's name is not its id");
  assert.equal(planSignupUrl(REGISTER, notSold("Auto-AI")), REGISTER, "the $100 plan's name is not its id");
  assert.equal(planSignupUrl(REGISTER, notSold("auto-ai")), REGISTER, "auto-ai is a Shopify plan handle, not an app plan id");
  assert.equal(planSignupUrl(REGISTER, notSold("constructor")), REGISTER, "object built-ins are not plans");
  assert.equal(planSignupTier("free"), null);
});

test("the plan id joins an existing query with & and stays before a #hash", () => {
  assert.equal(planSignupUrl(`${REGISTER}?origin=pricing`, "growth"), `${REGISTER}?origin=pricing&plan=growth`);
  assert.equal(planSignupUrl(`${REGISTER}?`, "growth"), `${REGISTER}?plan=growth`);
  assert.equal(planSignupUrl(`${REGISTER}#top`, "growth"), `${REGISTER}?plan=growth#top`);
  assert.equal(planSignupUrl(`${REGISTER}?a=1#top`, "autopilot"), `${REGISTER}?a=1&plan=autopilot#top`);
});

test("every link carries a plan id the app sells, and no interval", () => {
  assert.deepEqual([...PLAN_SIGNUP_TIERS].sort(), [...APP_MAIN_PLAN_IDS].sort());
  for (const tier of PLAN_SIGNUP_TIERS) {
    const url = new URL(planSignupUrl(REGISTER, tier));
    assert.equal(url.pathname, "/register");
    assert.equal(url.searchParams.get("plan"), tier);
    assert.equal(url.searchParams.get("interval"), null, `${tier}: main plans have no annual price`);
  }
});

test("every paid card in lib/pricing.ts has a plan id the app sells, Free has none, and tiers are unique", () => {
  assert.ok(PLANS.length >= 4, `read ${PLANS.length} cards from lib/pricing.ts PLANS`);
  assert.equal(new Set(PLANS.map((p) => p.tier)).size, PLANS.length, "two cards share a tier");
  for (const card of PLANS) {
    if (card.price === 0) {
      assert.equal(planSignupTier(card.tier), null, `${card.name} is free and must keep the plain signup link`);
    } else {
      assert.ok(planSignupTier(card.tier), `${card.name} ($${card.price}) has tier "${card.tier}", which the app doesn't sell`);
    }
  }
  for (const tier of PLAN_SIGNUP_TIERS) {
    assert.ok(PLANS.some((c) => c.tier === tier && c.price > 0), `${tier} is not a paid plan in lib/pricing.ts`);
  }
});

test("the plan cards build their button links with planSignupUrl and the card's tier", () => {
  const src = readFileSync(join(ROOT, "components", "PricingPlans.tsx"), "utf8");
  assert.match(src, /import \{ planSignupUrl \} from "@\/lib\/plan-signup";/);
  assert.match(src, /href=\{planSignupUrl\(registerUrl, plan\.tier\)\}/);
  assert.doesNotMatch(src, /href=\{registerUrl\}/, "a card still links to plain signup");
});

// The app shows signup on every logged-out path except /login (draftly.blog src/App.tsx), so a
// returning customer who clicked "Log in" saw "Create your account".
test("Log in in the header goes to the app's sign-in page", () => {
  const src = readFileSync(join(ROOT, "components", "Header.tsx"), "utf8");
  assert.match(src, /const loginUrl = `\$\{s\.appName\}\/login`;/);
  const logInLinks = [...src.matchAll(/<a\s+href=\{([^}]+)\}[^>]*>\s*Log in\s*<\/a>/g)];
  assert.equal(logInLinks.length, 2, "desktop header and phone menu");
  for (const link of logInLinks) assert.equal(link[1], "loginUrl");
});

// The homepage FAQ (lib/faq.ts CODE_FAQS) told returning customers to sign in at the bare app
// address, which shows "Create your account" (D-review 2026-12-23, finding 6).
test("the FAQ sends people who want to sign in to the app's sign-in page", () => {
  const src = readFileSync(join(ROOT, "lib", "faq.ts"), "utf8");
  assert.match(src, /Sign in at app\.draftly\.blog\/login\./);
  assert.doesNotMatch(src, /app\.draftly\.blog(?!\/login)/, "a bare app address is still in the FAQ");
});
