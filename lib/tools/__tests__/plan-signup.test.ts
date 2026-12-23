import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLAN_SIGNUP_TIERS, planSignupTier, planSignupUrl } from "../../plan-signup.ts";

// Signup links from the marketing site into the app (QA 2026-12-23, M4 and M15).

const ROOT = join(import.meta.dirname, "..", "..", "..");
const REGISTER = "https://app.draftly.blog/register";

// Main plans the app's signup page accepts in `?plan=` (draftly.blog repo, src/lib/planIntent.ts
// PURCHASABLE, origin/main 7eaa498). They are sold monthly only; a missing interval means monthly.
const APP_MAIN_PLAN_IDS = ["solopreneur", "growth", "autopilot"];

/**
 * Name and price of each card in lib/pricing.ts PLANS, read from the source: that file's imports
 * have no .ts extension, so node --test can't load it.
 */
function pricingCards(): { name: string; price: number }[] {
  const src = readFileSync(join(ROOT, "lib", "pricing.ts"), "utf8");
  const start = src.indexOf("export const PLANS");
  const end = src.indexOf("\n];", start);
  assert.ok(start !== -1 && end !== -1, "PLANS not found in lib/pricing.ts");
  const block = src.slice(start, end);
  const names = [...block.matchAll(/^ {4}name: "([^"]+)",$/gm)];
  return names.map((m, i) => {
    const entry = block.slice(m.index, names[i + 1]?.index ?? block.length);
    const price = entry.match(/^ {4}price: (\d+),$/m);
    assert.ok(price, `${m[1]}: no price found in lib/pricing.ts`);
    return { name: m[1], price: Number(price[1]) };
  });
}

test("each paid plan card links to signup with its plan id", () => {
  assert.equal(planSignupUrl(REGISTER, "Solopreneur"), `${REGISTER}?plan=solopreneur`);
  assert.equal(planSignupUrl(REGISTER, "Growth"), `${REGISTER}?plan=growth`);
  assert.equal(planSignupUrl(REGISTER, "Autopilot"), `${REGISTER}?plan=autopilot`);
});

test("Free, and a name the map doesn't know, keep the plain signup link", () => {
  assert.equal(planSignupUrl(REGISTER, "Free"), REGISTER);
  assert.equal(planSignupUrl(REGISTER, "Scale"), REGISTER);
  assert.equal(planSignupUrl(REGISTER, "growth"), REGISTER, "names match exactly, as written on the card");
  assert.equal(planSignupUrl(REGISTER, "constructor"), REGISTER, "object built-ins are not plans");
  assert.equal(planSignupTier("Free"), null);
});

test("the plan id joins an existing query with & and stays before a #hash", () => {
  assert.equal(planSignupUrl(`${REGISTER}?origin=pricing`, "Growth"), `${REGISTER}?origin=pricing&plan=growth`);
  assert.equal(planSignupUrl(`${REGISTER}?`, "Growth"), `${REGISTER}?plan=growth`);
  assert.equal(planSignupUrl(`${REGISTER}#top`, "Growth"), `${REGISTER}?plan=growth#top`);
  assert.equal(planSignupUrl(`${REGISTER}?a=1#top`, "Autopilot"), `${REGISTER}?a=1&plan=autopilot#top`);
});

test("every link carries a plan id the app sells, and no interval", () => {
  for (const name of Object.keys(PLAN_SIGNUP_TIERS)) {
    const url = new URL(planSignupUrl(REGISTER, name));
    assert.equal(url.pathname, "/register");
    assert.ok(APP_MAIN_PLAN_IDS.includes(url.searchParams.get("plan") ?? ""), `${name}: ${url.search}`);
    assert.equal(url.searchParams.get("interval"), null, `${name}: main plans have no annual price`);
  }
});

test("every paid card in lib/pricing.ts has a plan id, Free has none, and the map has no stale names", () => {
  const cards = pricingCards();
  assert.ok(cards.length >= 4, `read ${cards.length} cards from lib/pricing.ts PLANS`);
  for (const card of cards) {
    if (card.price === 0) {
      assert.equal(planSignupTier(card.name), null, `${card.name} is free and must keep the plain signup link`);
    } else {
      assert.ok(planSignupTier(card.name), `${card.name} ($${card.price}) has no plan id in lib/plan-signup.ts`);
    }
  }
  for (const name of Object.keys(PLAN_SIGNUP_TIERS)) {
    assert.ok(cards.some((c) => c.name === name && c.price > 0), `${name} is not a paid plan in lib/pricing.ts`);
  }
});

test("the plan cards build their button links with planSignupUrl", () => {
  const src = readFileSync(join(ROOT, "components", "PricingPlans.tsx"), "utf8");
  assert.match(src, /import \{ planSignupUrl \} from "@\/lib\/plan-signup";/);
  assert.match(src, /href=\{planSignupUrl\(registerUrl, plan\.name\)\}/);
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
