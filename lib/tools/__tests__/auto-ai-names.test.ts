import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { PAID_PLANS, PLANS, planByTier } from "../../pricing.ts";
import { AUTO_AI_NAME, AUTO_AI_PLAN_LINE, AUTO_AI_SHORT, AUTOPILOT_CREDITS_NOTE, AUTOPILOT_RULES, AUTO_MODE_RULES } from "../../automation.ts";
import { fixWpShopifyClaims } from "../../publishing.ts";
import { fixWpFaqNames, fixWpNames, oldNamesLeft } from "../../wp-names.ts";
import { copySentences } from "./shopify-copy.ts";

// Preston, 2026-12-28 ("yes, do both renames"): the $100 plan is "Auto-AI" (was Autopilot), and the
// feature it includes is "Draftly Auto-AI" ("Auto-AI" in tight labels and later mentions in a block).
// The WordPress plugin's own feature is "WordPress auto mode". Identifiers keep "autopilot": the tier
// id, the signup link's plan=autopilot, the feature page id and the /feature/autopilot redirect.

const ROOT = join(import.meta.dirname, "..", "..", "..");
const read = (...p: string[]) => readFileSync(join(ROOT, ...p), "utf8");

test("the $100 plan is Auto-AI with tier autopilot, and its card leads with Draftly Auto-AI", () => {
  const plan = planByTier("autopilot");
  assert.equal(plan.name, "Auto-AI");
  assert.equal(plan.price, 100);
  assert.equal(plan, PAID_PLANS[PAID_PLANS.length - 1]);
  assert.deepEqual(PLANS.map((p) => p.tier), ["free", "solopreneur", "growth", "autopilot"]);
  assert.equal(AUTO_AI_NAME, "Draftly Auto-AI");
  assert.equal(AUTO_AI_SHORT, "Auto-AI");
  // The app's src/config/autopilotCopy.ts AUTOPILOT_PLAN_FEATURES leads with the same line.
  assert.equal(AUTO_AI_PLAN_LINE, "Draftly Auto-AI: posting schedules you turn on");
  assert.equal(plan.features[0], AUTO_AI_PLAN_LINE);
});

test("the shared rules name Draftly Auto-AI, and the plugin's feature is WordPress auto mode", () => {
  assert.match(AUTOPILOT_RULES, /^Draftly Auto-AI runs only on the posting schedules you turn on\./);
  assert.match(AUTOPILOT_CREDITS_NOTE, /They are not how many posts Draftly Auto-AI publishes\.$/);
  assert.match(AUTO_MODE_RULES, /^WordPress auto mode is off until/);
  for (const text of [AUTOPILOT_RULES, AUTOPILOT_CREDITS_NOTE, AUTO_MODE_RULES]) assert.doesNotMatch(text, /Autopilot|Auto Mode/);
});

test("identifiers keep autopilot: the feature page id, its URL and the old URL's redirect", () => {
  assert.match(read("lib", "features.ts"), /id: "autopilot",\n\s*slug: "automated-blogging",/);
  assert.match(read("lib", "feature-redirects.ts"), /autopilot: "automated-blogging",/);
});

// ---- The old names stay off the site's own copy ----

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "__tests__" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.(ts|tsx|txt|md)$/.test(name)) out.push(p);
  }
  return out;
}

/** Files whose code names the old word on purpose, to find it in WordPress text. */
const QUOTES_OLD_NAMES = new Set(["lib/wp-names.ts"]);

/**
 * "Autopilot" that may stay in a file's copy, and only that phrase: competitors' own feature names,
 * and the one WordPress phrase lib/publishing.ts's Shopify fix writes back, which lib/wp-names.ts
 * renames right after. Any other "Autopilot" in these files fails. Lowercase "on autopilot" never matches.
 */
const KEPT_OLD_NAMES: Record<string, RegExp> = {
  "app/koala-ai-review/page.tsx": /Content Calendar Autopilot/g,
  "lib/publishing.ts": /Autopilot publishes live only to WordPress/g,
};

test("no copy on the site calls the plan or the feature Autopilot, or anything auto mode but WordPress auto mode", () => {
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d))).map((f) => relative(ROOT, f));
  assert.ok(files.length > 50, "found the source files");
  const hits: string[] = [];
  for (const rel of files) {
    if (QUOTES_OLD_NAMES.has(rel)) continue;
    for (const s of copySentences(rel, read(rel))) {
      const rest = KEPT_OLD_NAMES[rel] ? s.replace(KEPT_OLD_NAMES[rel], "") : s;
      if (/\bAutopilot\b/.test(rest)) hits.push(`${rel}: ${s}`);
      if (/(?<!WordPress )\bauto[- ]mode\b/i.test(s)) hits.push(`${rel} (the plugin's feature is "WordPress auto mode", the schedule feature Draftly Auto-AI): ${s}`);
    }
  }
  assert.deepEqual(hits, [], "the plan is lib/pricing.ts PLANS' name (planByTier(\"autopilot\").name) and the feature AUTO_AI_NAME (lib/automation.ts)");
});

// ---- WordPress text the site can't edit ----

// The homepage FAQ answer in WordPress that names the plan and the feature, word for word as served
// on 2026-12-28 (unchanged since 2026-12-23; shopify-claims.test.ts holds the same text).
const WP_POSTS_ANSWER =
  "Your first post is free, no credit card required. Paid plans run from $29 a month, with credits for about 66 posts, to $100 a month on the Autopilot plan, with credits for about 333 posts, on our default model. Autopilot publishes live only to WordPress or Shopify, with Search Console connected. Otherwise it saves drafts. Live posts start at 1 a week on most sites and never go over 7 a week or 2 a day. The pricing page has the full breakdown.";

test("the WordPress FAQ answer gets the new names, after the Shopify fix", () => {
  const fixed = fixWpNames(fixWpShopifyClaims(WP_POSTS_ANSWER));
  assert.equal(
    fixed,
    WP_POSTS_ANSWER.replace("on the Autopilot plan,", "on the Auto-AI plan,").replace(
      "Autopilot publishes live only to WordPress or Shopify,",
      "Draftly Auto-AI publishes live only to WordPress,",
    ),
  );
  assert.deepEqual(oldNamesLeft(fixed), []);
  assert.equal(fixWpNames(fixed), fixed, "running it twice changes nothing more");
  const other = "Most users do a light read-through and make a few tweaks before publishing. SEObot runs your blog on autopilot.";
  assert.equal(fixWpNames(other), other);
  assert.deepEqual(oldNamesLeft(other), [], "lowercase autopilot is a competitor phrase, not the old name");
  // The homepage applies the Shopify fixes first: they match the old wording.
  assert.match(read("lib", "faq.ts"), /const fixed = fixWpFaqNames\(fixWpFaqs\(wp\)\);/);
});

test("a WordPress FAQ that still says Autopilot after the fixes is reported in the build log", () => {
  const warnings: string[] = [];
  const warn = (m: string) => warnings.push(m);
  const today = fixWpFaqNames([{ title: "How many posts can I generate?", answer: fixWpShopifyClaims(WP_POSTS_ANSWER) }], warn);
  assert.deepEqual(warnings, [], "today's answer is fixed, nothing to report");
  assert.doesNotMatch(today[0].answer, /Autopilot/);
  fixWpFaqNames([{ title: "What does Autopilot cost?", answer: "Autopilot is our top plan." }], warn);
  assert.equal(warnings.length, 2, "the question and the answer each still say Autopilot");
  for (const w of warnings) assert.match(w, /^\[auto-ai-names\] The WordPress FAQ "What does Autopilot cost\?" still says Autopilot: /);
});
