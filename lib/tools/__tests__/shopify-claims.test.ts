import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  CMS_WITH_SHOPIFY,
  ONE_CLICK_AND,
  ONE_CLICK_CMS,
  ONE_CLICK_OR,
  PUBLISHES_TO,
  SHOPIFY_NOTE,
  SHOPIFY_TODAY,
  fixWpShopifyClaims,
  integrationsCaption,
} from "../../publishing.ts";
import { AUTOPILOT_LIVE_CMS, AUTOPILOT_RULES } from "../../automation.ts";
import { OG_IMAGES } from "../../og-images.ts";
import { INDUSTRIES } from "../../industries.ts";

// Shopify wording, option C (approved by Preston on 2026-12-23): no store can connect to Shopify
// right now, so nothing on the site says Draftly publishes to Shopify in one click or on Autopilot.
// It says "copy and paste into Shopify today, a Shopify app is on the way", and the publishing page
// keeps its title and URL until the app is live. Facts and sources are in lib/publishing.ts.

const ROOT = join(import.meta.dirname, "..", "..", "..");
const DASHES = /[–—]/;

// ---- The shared wording ----

test("Shopify isn't a one-click platform, and the lists say so", () => {
  assert.deepEqual([...ONE_CLICK_CMS], ["WordPress", "Webflow", "Ghost", "Squarespace", "HubSpot"]);
  assert.equal(ONE_CLICK_OR, "WordPress, Webflow, Ghost, Squarespace or HubSpot");
  assert.equal(ONE_CLICK_AND, "WordPress, Webflow, Ghost, Squarespace and HubSpot");
  assert.equal(CMS_WITH_SHOPIFY, "WordPress, Webflow, Ghost, Squarespace, HubSpot or Shopify (copy and paste)");
  assert.equal(PUBLISHES_TO, "WordPress, Webflow, Ghost, Squarespace and HubSpot, plus Shopify by copy and paste");
});

test("the Shopify lines are the approved wording and point at the real menu item", () => {
  assert.equal(SHOPIFY_TODAY, "Copy and paste into Shopify today. A Shopify app is on the way.");
  // The app's Publish menu item from workstream W0 (src/components/PublishMenu.tsx).
  assert.match(SHOPIFY_NOTE, /choose Publish > Shopify \(copy and paste\)/);
  assert.match(SHOPIFY_NOTE, /each field ready to paste, including the meta title, meta description and slug/);
  assert.match(SHOPIFY_NOTE, /A Shopify app is on the way\.$/);
  for (const s of [ONE_CLICK_OR, ONE_CLICK_AND, CMS_WITH_SHOPIFY, PUBLISHES_TO, SHOPIFY_TODAY, SHOPIFY_NOTE]) {
    assert.doesNotMatch(s, DASHES, s);
    assert.doesNotMatch(s, /\bone[- ]click\b[^.]*Shopify|Shopify[^.(]*\bone[- ]click\b/i, s);
  }
});

test("Autopilot publishes live only to WordPress", () => {
  assert.deepEqual([...AUTOPILOT_LIVE_CMS], ["WordPress"]);
  assert.match(AUTOPILOT_RULES, /publishes live only to WordPress, and only while Search Console/);
  assert.doesNotMatch(AUTOPILOT_RULES, /Shopify/);
});

// ---- The homepage parts edited in WordPress ----

test("the Integrations caption keeps Shopify out of one click, whatever WordPress lists", () => {
  // What wp.draftly.blog returned on 2026-12-23, and the code fallback (lib/graphql.ts).
  assert.equal(
    integrationsCaption(["WordPress", "Shopify", "Ghost", "Webflow", "HubSpot", "Squarespace"]),
    "Publish to WordPress, Ghost, Webflow, HubSpot or Squarespace in one click. Copy and paste into Shopify today. A Shopify app is on the way.",
  );
  assert.equal(
    integrationsCaption(["WordPress", "Ghost", "Webflow", "HubSpot", "Squarespace"]),
    "Publish to WordPress, Ghost, Webflow, HubSpot or Squarespace in one click. Copy and paste into Shopify today. A Shopify app is on the way.",
  );
  assert.equal(integrationsCaption(["WordPress", "shopify"]), `Publish to WordPress in one click. ${SHOPIFY_TODAY}`);
  const src = readFileSync(join(ROOT, "components", "Integrations.tsx"), "utf8");
  assert.match(src, /caption=\{integrationsCaption\(integrations\.nodes\.map\(\(p\) => p\.title\)\)\}/);
});

// The two homepage FAQ answers in WordPress that named Shopify, word for word as served on 2026-12-23.
const WP_CMS_ANSWER =
  "Draftly currently supports direct publishing to WordPress, Shopify, Ghost, Webflow, HubSpot, and Squarespace. All integrations are available on every plan, including the free tier.";
const WP_POSTS_ANSWER =
  "Your first post is free, no credit card required. Paid plans run from $29 a month, with credits for about 66 posts, to $100 a month on the Autopilot plan, with credits for about 333 posts, on our default model. Autopilot publishes live only to WordPress or Shopify, with Search Console connected. Otherwise it saves drafts. Live posts start at 1 a week on most sites and never go over 7 a week or 2 a day. The pricing page has the full breakdown.";

test("WordPress FAQ answers that say Draftly publishes to Shopify are corrected", () => {
  assert.equal(
    fixWpShopifyClaims(WP_CMS_ANSWER),
    "Draftly currently supports direct publishing to WordPress, Ghost, Webflow, HubSpot and Squarespace. Copy and paste into Shopify today. A Shopify app is on the way. All integrations are available on every plan, including the free tier.",
  );
  assert.equal(
    fixWpShopifyClaims(WP_POSTS_ANSWER),
    WP_POSTS_ANSWER.replace("Autopilot publishes live only to WordPress or Shopify,", "Autopilot publishes live only to WordPress,"),
  );
  // Running it twice changes nothing more, and other answers pass through untouched.
  for (const a of [WP_CMS_ANSWER, WP_POSTS_ANSWER]) assert.equal(fixWpShopifyClaims(fixWpShopifyClaims(a)), fixWpShopifyClaims(a));
  const other = "Most users do a light read-through and make a few tweaks before publishing.";
  assert.equal(fixWpShopifyClaims(other), other);
  const faq = readFileSync(join(ROOT, "lib", "faq.ts"), "utf8");
  assert.match(faq, /answer: fixWpShopifyClaims\(f\.answer\)/);
});

// ---- Pictures and diagrams ----

test("share image alt text describes the logos instead of saying Draftly publishes to Shopify", () => {
  const alts = [...Object.values(OG_IMAGES).map((o) => o.alt), readFileSync(join(ROOT, "app", "opengraph-image.alt.txt"), "utf8")];
  for (const alt of alts) {
    if (!alt.includes("Shopify")) continue;
    assert.match(alt, /logos of [^.]*Shopify/, alt);
    assert.doesNotMatch(alt, /publishing to [^.:]*Shopify/, alt);
  }
});

test("the connector diagram doesn't show Shopify as a place you publish from Draftly", () => {
  const src = readFileSync(join(ROOT, "components", "ConnectorDiagram.tsx"), "utf8");
  assert.doesNotMatch(src, /SiShopify|name: "Shopify"/);
});

test("the industry pages mark Shopify as copy and paste", () => {
  for (const industry of INDUSTRIES) {
    const text = JSON.stringify(industry);
    for (const m of text.matchAll(/[^."]*\bShopify\b[^."]*/g)) {
      assert.match(m[0], /Shopify \(copy and paste\)/, `${industry.slug}: ${m[0]}`);
    }
  }
});

// ---- Every other mention of Shopify in the site's copy ----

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

/** Wording that tells the truth about Shopify today. A line passes if it, or it plus the next line, has one. */
const HONEST = /copy and paste|ready to paste|Shopify app|logos of/;

/**
 * Lines that name Shopify without that wording, and why they may. Each entry is a piece of one
 * source line. Add to this list only for facts about other tools or text that makes no promise.
 */
const ALLOWED: Record<string, { why: string; lines: string[] }> = {
  "lib/features.ts": {
    why: "the publishing page keeps its title and H1 lead until the Shopify app is live (option C); the H1 accent no longer says one click",
    lines: [
      'title: "Publish AI Blog Posts to WordPress and Shopify | Draftly",',
      'h1: { lead: "Publish blog posts to WordPress and Shopify", accent: "with the SEO fields ready" },',
    ],
  },
  "app/mcp/page.tsx": {
    why: "says where publishing credentials are kept, not that Shopify publishing works (a protect-tier page in Search Console, left alone)",
    lines: ["Your WordPress, Shopify and other publishing credentials stay on Draftly's servers."],
  },
  "components/VideoSection.tsx": {
    why: "the narrated demo's transcript must match its audio; no page renders it (claims.test.ts)",
    lines: ['"Then publish it in one click to WordPress, Shopify, Webflow, Ghost, Squarespace, or HubSpot.'],
  },
  "lib/tools/checks/ai-visibility.ts": { why: "sitemap advice about Shopify stores", lines: ["(Yoast, Rank Math, Shopify and Squarespace make one for you)"] },
  "lib/tools/checks/content-refresh.ts": { why: "sitemap advice about Shopify stores", lines: ["(Yoast, Rank Math, Shopify, Webflow and Squarespace do)"] },
  "app/arvow-review/page.tsx": {
    why: "Arvow's own publishing list",
    lines: ['them: "9 platforms, including WordPress, Shopify, Webflow', "<B>Publishing:</B> 9 platforms, including WordPress, Shopify"],
  },
  "app/best-ai-for-seo/page.tsx": {
    why: "Koala's and SEOWriting.ai's publishing lists",
    lines: ["<B>Koala</B> is $25 a month for 45,000 words and publishes to WordPress, Shopify, Webflow and Ghost.", "and Shopify."],
  },
  "app/koala-ai-review/page.tsx": {
    why: "Koala's publishing list",
    lines: [
      'a: "For bulk SEO and affiliate articles on WordPress, Shopify, Webflow or Ghost',
      "Amazon data for affiliate posts and publishing to WordPress, Shopify, Webflow and Ghost.",
      "<B>Publishing targets.</B> Koala lists WordPress, Shopify, Webflow and Ghost",
      "publish to WordPress, Shopify, Webflow or Ghost.",
    ],
  },
  "lib/competitor-reviews.ts": {
    why: "Koala's publishing list",
    lines: ['export const KOALA_PUBLISHING = "WordPress, Shopify, Webflow and Ghost, plus webhooks";', "summary: `Koala sells words."],
  },
  "lib/llms.ts": { why: "the Koala review's summary", lines: ["- [Koala AI Review](${SITE_URL}/koala-ai-review)"] },
  "lib/writesonic-alternatives.ts": {
    why: "Koala's and SEOWriting.ai's publishing lists",
    lines: [
      'publishing: "WordPress, Shopify, Webflow and Ghost, plus webhooks",',
      'summary: "Koala prices by the word. Starter is $25 a month for 45,000 words. Every plan publishes to WordPress, Shopify',
      'publishing: "WordPress and Shopify",',
      "Every plan, including the free one, publishes to WordPress and Shopify.",
      'pickIf: "Price per article matters most and you publish to WordPress or Shopify.",',
      "Its pricing page lists only WordPress and Shopify.",
    ],
  },
  "lib/decision-pages.ts": {
    why: "other tools' publishing lists (SEOWriting.ai, Arvow, Koala, ChatSEO and the rest)",
    lines: [
      'publishing: "WordPress and Shopify",',
      'publishing: "9 platforms, including WordPress, Shopify, Webflow, Ghost, Squarespace, Framer and Blogger",',
      'publishing: "WordPress, Shopify, Webflow, Wix, Ghost, Notion and Framer",',
      'publishing: "WordPress, Shopify and Webflow",',
      '"ChatSEO reads your Search Console',
      "Every plan, including the free one, publishes to WordPress and Shopify.",
      "You mainly used Distribb for article volume and you publish to WordPress or Shopify.",
      "Its pricing page lists only WordPress and Shopify.",
      "Every plan publishes to WordPress, Shopify, Webflow and Ghost, and new accounts get 5,000 words free.",
      "with WordPress and Shopify publishing on every plan.",
      "Price per article matters most and your site runs on WordPress or Shopify.",
      "with publishing to WordPress, Shopify, Webflow and Ghost.`,",
      "Every plan publishes to WordPress and Shopify, and you get 3 articles free.",
      'pickIf: "Price per article matters most and you publish to WordPress or Shopify.",',
      "summary: `Koala prices by the word. Starter is $${KOALA_STARTER.monthly}",
      "for up to 50 articles, publishing to WordPress or Shopify. The free plan gives you 3 articles to test it.",
      "You're on WordPress or Shopify and the budget is tight.",
      "You use Koala for volume and publish to WordPress or Shopify.",
    ],
  },
};

/** Non-comment lines, trimmed. Comments may quote an old claim to explain it. */
const codeLines = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .map((line) => line.trim());

test("every mention of Shopify says copy and paste, or is a fact about another tool", () => {
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d)));
  assert.ok(files.length > 50, "found the source files");
  const problems: string[] = [];
  const used = new Set<string>();
  for (const file of files) {
    const rel = relative(ROOT, file);
    if (rel === "lib/publishing.ts") continue; // the source of truth, tested above
    const lines = codeLines(file);
    lines.forEach((line, i) => {
      // "Shopify" as a word: CMS_WITH_SHOPIFY and other identifiers don't count.
      if (!/(?<![A-Za-z_])Shopify/.test(line) || HONEST.test(`${line} ${lines[i + 1] ?? ""}`)) return;
      const hit = ALLOWED[rel]?.lines.find((piece) => line.includes(piece));
      if (hit) used.add(`${rel}\u0000${hit}`);
      else problems.push(`${rel}: ${line}`);
    });
  }
  assert.deepEqual(problems, [], "say copy and paste (lib/publishing.ts) or add the line to ALLOWED with a reason");
  const stale = Object.entries(ALLOWED).flatMap(([rel, { lines }]) => lines.filter((l) => !used.has(`${rel}\u0000${l}`)).map((l) => `${rel}: ${l}`));
  assert.deepEqual(stale, [], "ALLOWED lists a line that no longer exists; remove it");
});

// The exact claims this change took off the site. Matched across wrapped lines.
const RETIRED_SHOPIFY: { phrase: RegExp; why: string }[] = [
  { phrase: /(WordPress|Squarespace|HubSpot|Ghost|Webflow),? (and|or) Shopify (once|need)|(WordPress and|or) Shopify on a schedule/, why: "Autopilot can't publish to Shopify" },
  { phrase: /Live (auto-publishing|posts) to WordPress and Shopify/, why: "Autopilot can't publish to Shopify" },
  { phrase: /Automatic publishing works with WordPress and Shopify/, why: "Autopilot can't publish to Shopify" },
  { phrase: /publishes live only to WordPress or Shopify/, why: "Autopilot can't publish to Shopify" },
  { phrase: /six CMSs|Publish to 6 platforms|six publishing platforms/, why: "Shopify isn't a one-click platform" },
  { phrase: /Shopify blog posts with/, why: "Shopify gets the fields ready to paste, not filled in" },
  { phrase: /(to|publishing to) WordPress, Shopify, (Ghost|Webflow)/, why: "Shopify listed among one-click platforms" },
  { phrase: /Publish to Shopify, Webflow/, why: "Shopify listed among one-click platforms" },
];

test("the retired Shopify claims stay off the site's own copy", () => {
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d)));
  const hits: string[] = [];
  for (const file of files) {
    const rel = relative(ROOT, file);
    if (rel === "lib/publishing.ts") continue; // its WordPress fixes quote the old answers on purpose
    // Lines in ALLOWED are other tools' facts; the rest is Draftly's own copy.
    const allowed = ALLOWED[rel]?.lines ?? [];
    const text = codeLines(file).filter((line) => !allowed.some((piece) => line.includes(piece))).join(" ");
    for (const r of RETIRED_SHOPIFY) if (r.phrase.test(text)) hits.push(`${rel} (${r.why})`);
  }
  assert.deepEqual(hits, []);
});
