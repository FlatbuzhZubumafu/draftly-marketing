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
  fixWpFaqs,
  fixWpShopifyClaims,
  integrationsCaption,
  shopifySentencesLeft,
} from "../../publishing.ts";
import { AUTOPILOT_LIVE_CMS, AUTOPILOT_RULES } from "../../automation.ts";
import { OG_IMAGES } from "../../og-images.ts";
import { INDUSTRIES } from "../../industries.ts";
import { HONEST, SHOPIFY, claimsShopifyPublishing, copyPieces, copySentences, sentences } from "./shopify-copy.ts";

// Shopify wording, option C (approved by Preston on 2026-12-23): no store can connect to Shopify
// right now, so nothing on the site says Draftly publishes to Shopify in one click or with Draftly Auto-AI.
// It says "copy and paste into Shopify today, a Shopify app is on the way", and the publishing page
// keeps its title and URL until the app is live. Facts and sources are in lib/publishing.ts.

const ROOT = join(import.meta.dirname, "..", "..", "..");
const DASHES = /[–—]/;
const read = (...path: string[]) => readFileSync(join(ROOT, ...path), "utf8");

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
    for (const sentence of sentences(s)) assert.equal(claimsShopifyPublishing(sentence), false, sentence);
  }
});

test("Draftly Auto-AI publishes live only to WordPress", () => {
  assert.deepEqual([...AUTOPILOT_LIVE_CMS], ["WordPress"]);
  assert.match(AUTOPILOT_RULES, /publishes live only to WordPress, and only while Search Console/);
  assert.doesNotMatch(AUTOPILOT_RULES, /Shopify/);
});

test("the launch-day notes include the limits on store-installed accounts", () => {
  // Preston's decision of 2026-12-23 (critique H2): pages that promise MCP or team seats need a
  // caveat for accounts installed from the Shopify App Store. Keep this in the launch-day list.
  const header = read("lib", "publishing.ts").split("\n").filter((l) => l.startsWith("//")).join(" ");
  assert.match(header, /no MCP connector, no team invites, no password sign-in, and its sessions end after\s*\/\/\s*24 hours/);
  assert.match(header, /lib\/decision-pages\.ts, app\/mcp\/page\.tsx, app\/pricing\/page\.tsx/);
});

// ---- The publishing page and the pricing table ----

test("the publishing page tells a Shopify visitor what they get, and its description fits in Google", () => {
  // The H1 still names Shopify (option C), so the "difference" band says what Shopify gets.
  const band = read("lib", "feature-pages.ts").match(/\n  publishing: \{\n    problem:[\s\S]*?\n  \},/)?.[0] ?? "";
  assert.match(band, /close: "For Shopify, Draftly gives you the title, body, slug, meta title and meta description ready to paste instead\./);
  // Meta description: 160 characters or fewer, so Google shows the Shopify part too.
  const description = `Publish to ${ONE_CLICK_AND} in one click, with meta title, description and slug filled in. Shopify: ready to paste.`;
  assert.ok(read("lib", "features.ts").includes("`Publish to ${ONE_CLICK_AND} in one click, with meta title, description and slug filled in. Shopify: ready to paste.`"));
  assert.ok(description.length <= 160, `${description.length} characters`);
});

test("the pricing table's Shopify row says each field, not every field", () => {
  // The copy window gives 8 fields to copy and the image as a download (workstream W0).
  const pricing = read("lib", "pricing.ts");
  assert.match(pricing, /label: "Shopify: each field ready to copy and paste \(a Shopify app is on the way\)", values: \[true, true, true, true\]/);
  assert.doesNotMatch(pricing, /every field/);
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
  // An empty list (or only Shopify) from WordPress falls back to the app's list.
  for (const titles of [[], ["Shopify"]]) assert.equal(integrationsCaption(titles), `Publish to ${ONE_CLICK_OR} in one click. ${SHOPIFY_TODAY}`);
  const src = read("components", "Integrations.tsx");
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
});

test("a WordPress FAQ answer reworded around the fixes is reported in the build log", () => {
  const warnings: string[] = [];
  const warn = (m: string) => warnings.push(m);
  // Today's answers: fixed, nothing to report.
  const fixed = fixWpFaqs(
    [
      { title: "Which CMS platforms does Draftly support?", answer: WP_CMS_ANSWER },
      { title: "How many posts can I generate?", answer: WP_POSTS_ANSWER },
    ],
    warn,
  );
  assert.deepEqual(warnings, []);
  assert.deepEqual(fixed.map((f) => f.answer), [WP_CMS_ANSWER, WP_POSTS_ANSWER].map(fixWpShopifyClaims));
  // Someone rewords one in WordPress and keeps the claim: the fix misses it, the warning doesn't.
  const reworded = "<p>Draftly publishes to WordPress and Shopify in one click.</p><p>It works on every plan.</p>";
  const [out] = fixWpFaqs([{ title: "Which CMS platforms does Draftly support?", answer: reworded }], warn);
  assert.equal(out.answer, reworded, "the answer itself is left as WordPress wrote it");
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /"Which CMS platforms does Draftly support\?" still names Shopify without "copy and paste": "Draftly publishes to WordPress and Shopify in one click\."/);
  // Honest wording and answers that don't name Shopify pass quietly.
  assert.deepEqual(shopifySentencesLeft("Copy and paste into Shopify today. A Shopify app is on the way."), []);
  assert.deepEqual(shopifySentencesLeft("Most users make a few tweaks before publishing."), []);
  // The homepage runs every WordPress answer through it, then through the Auto-AI name fixes
  // (lib/wp-names.ts, auto-ai-names.test.ts).
  assert.match(read("lib", "faq.ts"), /const fixed = fixWpFaqNames\(fixWpFaqs\(wp\)\);/);
});

// ---- Pictures and diagrams ----

test("share image alt text describes the logos instead of saying Draftly publishes to Shopify", () => {
  const alts = [...Object.values(OG_IMAGES).map((o) => o.alt), read("app", "opengraph-image.alt.txt")];
  for (const alt of alts) {
    if (!alt.includes("Shopify")) continue;
    assert.match(alt, /logos of [^.]*Shopify/, alt);
    assert.doesNotMatch(alt, /publishing to [^.:]*Shopify/, alt);
  }
});

test("the connector diagram doesn't show Shopify as a place you publish from Draftly", () => {
  const src = read("components", "ConnectorDiagram.tsx");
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

// ---- How the copy is read: one sentence at a time ----

/** Sentences naming Shopify that break a rule, for a snippet of source. */
const flagged = (file: string, source: string) =>
  copySentences(file, source).filter((s) => SHOPIFY.test(s) && (!HONEST.test(s) || claimsShopifyPublishing(s)));

test("a one-click Shopify claim fails even when the next line says copy and paste", () => {
  // The three edits from the WORDING review (2026-12-23) that the old line-plus-next-line check let through.
  assert.deepEqual(
    flagged(
      "lib/pricing.ts",
      '  { label: `One-click publishing to Shopify, ${ONE_CLICK_CMS.join(", ")}`, values: [true, true, true, true] },\n' +
        '  { label: "Shopify: each field ready to copy and paste (a Shopify app is on the way)", values: [true, true, true, true] },',
    ),
    ['One-click publishing to Shopify, {…}'],
  );
  assert.deepEqual(
    flagged("lib/features.ts", 'limits: [\n  "Shopify posts go live in one click.",\n  "Wix isn\'t supported yet. Shopify app: copy and paste.",\n],'),
    ["Shopify posts go live in one click."],
  );
  assert.deepEqual(
    flagged("app/for-teams/page.tsx", "const P = () => (\n  <p>\n    Posts go to Shopify and {ONE_CLICK_OR} in one click.\n    Or copy and paste them.\n  </p>\n);"),
    [`Posts go to Shopify and ${ONE_CLICK_OR} in one click.`],
  );
  // Honest wording in the same sentence doesn't excuse a claim in another clause.
  assert.equal(claimsShopifyPublishing("Posts go to Shopify in one click, and a Shopify app is on the way."), true);
  assert.equal(claimsShopifyPublishing("Draftly publishes to WordPress and Shopify, or copy and paste into Wix."), true);
  assert.equal(claimsShopifyPublishing("Draftly sends it to Shopify."), true);
});

test("the honest forms in use pass", () => {
  for (const s of [
    `Send a finished post to ${ONE_CLICK_OR} in one click, or copy and paste it into Shopify.`,
    `It publishes to ${CMS_WITH_SHOPIFY}.`,
    `Draftly publishes in one click to ${ONE_CLICK_AND}, and Shopify works by copy and paste.`,
    "Other CMSs get the post ready for one-click publishing, and Shopify gets it ready to paste until the Shopify app is live.",
    "Shopify: each field ready to copy and paste (a Shopify app is on the way)",
    ...sentences(SHOPIFY_NOTE),
  ]) {
    assert.ok(HONEST.test(s), s);
    assert.equal(claimsShopifyPublishing(s), false, s);
  }
});

test("copy is read the way a visitor reads it", () => {
  // Inline tags join a sentence; block elements split it; shared constants and same-file string
  // constants are filled in; + concatenations read as one string; comments and imports are skipped.
  const src = [
    'import { CMS_WITH_SHOPIFY } from "./publishing.ts";',
    "// Draftly publishes to Shopify in one click (an old claim, quoted in a comment).",
    "const CMS_LINE = CMS_WITH_SHOPIFY;",
    'const body = "Then publish to " + CMS_LINE + ".";',
    "const A = () => <p><B>Koala</B> publishes to Shopify.</p>;",
    "const L = () => <ul><li>Shopify in one click</li><li>Copy and paste</li></ul>;",
    "const C = () => <Card caption={`Publish to ${CMS_LINE}.`}>It&apos;s free.</Card>;",
  ].join("\n");
  assert.deepEqual(copyPieces("x.tsx", src), [
    "Then publish to WordPress, Webflow, Ghost, Squarespace, HubSpot or Shopify (copy and paste).",
    "Koala publishes to Shopify.",
    "\u2029Shopify in one click\u2029\u2029Copy and paste\u2029",
    "It's free.",
    "Publish to WordPress, Webflow, Ghost, Squarespace, HubSpot or Shopify (copy and paste).",
  ]);
  assert.deepEqual(flagged("x.tsx", src), ["Koala publishes to Shopify.", "Shopify in one click"]);
  assert.deepEqual(sentences("One. Two!\nThree? Four"), ["One.", "Two!", "Three?", "Four"]);
});

// ---- Every mention of Shopify in the site's copy ----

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

/**
 * Sentences that name Shopify without saying copy and paste, and why they may. Each entry is a
 * whole sentence exactly as copySentences reads it ({…} stands for code), so editing one means
 * reading it again. Add to this list only for facts about other tools or text that makes no
 * promise about Draftly.
 */
const ALLOWED: Record<string, { why: string; sentences: string[] }> = {
  "lib/features.ts": {
    why: "the publishing page keeps its title and H1 lead until the Shopify app is live (option C); the H1 accent no longer says one click",
    sentences: ["Publish AI Blog Posts to WordPress and Shopify | Draftly", "Publish blog posts to WordPress and Shopify"],
  },
  "app/mcp/page.tsx": {
    why: "says where publishing credentials are kept, not that Shopify publishing works (a protect-tier page in Search Console; Preston decides, WORDING review L4)",
    sentences: ["Your WordPress, Shopify and other publishing credentials stay on Draftly's servers."],
  },
  "components/VideoSection.tsx": {
    why: "the narrated demo's transcript must match its audio; no page renders it (claims.test.ts)",
    sentences: ["Then publish it in one click to WordPress, Shopify, Webflow, Ghost, Squarespace, or HubSpot."],
  },
  "lib/tools/checks/ai-visibility.ts": {
    why: "sitemap advice about Shopify stores",
    sentences: ['Turn on your CMS or SEO plugin\'s sitemap (Yoast, Rank Math, Shopify and Squarespace make one for you), then add a "Sitemap:" line to robots.txt.'],
  },
  "lib/tools/checks/content-refresh.ts": {
    why: "sitemap advice about Shopify stores",
    sentences: ["Use a sitemap that outputs lastmod for each post (Yoast, Rank Math, Shopify, Webflow and Squarespace do)."],
  },
  "app/arvow-review/page.tsx": {
    why: "Arvow's own publishing list",
    sentences: [
      "9 platforms, including WordPress, Shopify, Webflow, Ghost, Squarespace, Framer and Blogger, plus Zapier and webhooks",
      "Publishing: 9 platforms, including WordPress, Shopify, Webflow, Ghost, Squarespace, Framer and Blogger, plus Zapier and webhooks.",
    ],
  },
  "app/best-ai-for-seo/page.tsx": {
    why: "Koala's and SEOWriting.ai's publishing lists",
    sentences: [
      "Koala is $25 a month for 45,000 words and publishes to WordPress, Shopify, Webflow and Ghost.",
      "SEOWriting.ai is $19 a month, or $14 billed yearly, for up to 50 articles, publishing to WordPress and Shopify.",
    ],
  },
  "app/koala-ai-review/page.tsx": {
    why: "Koala's publishing list",
    sentences: [
      "For bulk SEO and affiliate articles on WordPress, Shopify, Webflow or Ghost, the entry price is low and the feature list is long.",
      "It's built for volume: bulk writing, live Amazon data for affiliate posts and publishing to WordPress, Shopify, Webflow and Ghost.",
      "Pick Koala if you publish a lot of articles, run affiliate sites or manage several brands, and you publish to WordPress, Shopify, Webflow or Ghost.",
      "Koala lists WordPress, Shopify, Webflow and Ghost, plus webhooks for Zapier and Make.",
    ],
  },
  "lib/competitor-reviews.ts": {
    why: "Koala's publishing list",
    sentences: [
      "WordPress, Shopify, Webflow and Ghost, plus webhooks",
      "Starter is ${KOALA_STARTER.monthly} a month for {…} words on GPT-6 Luna, with bulk writing, live Amazon data and publishing to WordPress, Shopify, Webflow and Ghost.",
    ],
  },
  "lib/llms.ts": {
    why: "the Koala review's summary",
    sentences: [
      "- [Koala AI Review]({SITE_URL}/koala-ai-review): Koala AI (KoalaWriter) plans from $25 a month for 45,000 words on GPT-6 Luna, with 2x and 3x word multipliers for Claude Sonnet 5 and Opus 5.5, features by plan, publishing to WordPress, Shopify, Webflow and Ghost, and Koala vs Draftly.",
    ],
  },
  "lib/writesonic-alternatives.ts": {
    why: "Koala's and SEOWriting.ai's publishing lists",
    sentences: [
      "WordPress, Shopify, Webflow and Ghost, plus webhooks",
      "Every plan publishes to WordPress, Shopify, Webflow and Ghost, and new accounts get 5,000 words free.",
      "WordPress and Shopify",
      "Every plan, including the free one, publishes to WordPress and Shopify.",
      "Price per article matters most and you publish to WordPress or Shopify.",
      "Its pricing page lists only WordPress and Shopify.",
    ],
  },
  "lib/decision-pages.ts": {
    why: "other tools' publishing lists (SEOWriting.ai, Arvow, Koala, ChatSEO and the rest)",
    sentences: [
      "WordPress and Shopify",
      "9 platforms, including WordPress, Shopify, Webflow, Ghost, Squarespace, Framer and Blogger",
      "WordPress, Shopify, Webflow, Wix, Ghost, Notion and Framer",
      "WordPress, Shopify and Webflow",
      "It crawls your site, gives you a fix list and publishes to WordPress, Shopify and Webflow once you connect them.",
      "Every plan, including the free one, publishes to WordPress and Shopify.",
      "You mainly used Distribb for article volume and you publish to WordPress or Shopify.",
      "Its pricing page lists only WordPress and Shopify.",
      "Every plan publishes to WordPress, Shopify, Webflow and Ghost, and new accounts get 5,000 words free.",
      "Starter is $19 a month, or $14 billed yearly, for up to 50 articles, with WordPress and Shopify publishing on every plan.",
      "Price per article matters most and your site runs on WordPress or Shopify.",
      "Starter is ${KOALA_STARTER.monthly} a month for {…} words, with publishing to WordPress, Shopify, Webflow and Ghost.",
      "Every plan publishes to WordPress and Shopify, and you get 3 articles free.",
      "Price per article matters most and you publish to WordPress or Shopify.",
      "Starter is ${KOALA_STARTER.monthly} a month for {…} words, with live Amazon data for affiliate posts and publishing to WordPress, Shopify, Webflow and Ghost.",
      "Starter is $19 a month, or $14 billed yearly, for up to 50 articles, publishing to WordPress or Shopify.",
      "You're on WordPress or Shopify and the budget is tight.",
      "You use Koala for volume and publish to WordPress or Shopify.",
    ],
  },
};

/** Each source file's sentences of copy, with the ALLOWED ones marked. */
function siteSentences() {
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d)));
  assert.ok(files.length > 50, "found the source files");
  return files
    .map((file) => relative(ROOT, file))
    .filter((rel) => rel !== "lib/publishing.ts") // the source of truth, tested above; its WordPress fixes quote the old answers
    .map((rel) => {
      const allowed = new Set(ALLOWED[rel]?.sentences ?? []);
      return { rel, sentences: copySentences(rel, read(rel)).map((s) => ({ s, allowed: allowed.has(s) })) };
    });
}

test("every sentence naming Shopify says copy and paste, or is a fact about another tool", () => {
  const problems: string[] = [];
  const used = new Set<string>();
  for (const { rel, sentences } of siteSentences()) {
    for (const { s, allowed } of sentences) {
      if (!SHOPIFY.test(s)) continue;
      if (allowed) used.add(`${rel}\u0000${s}`);
      else if (claimsShopifyPublishing(s)) problems.push(`${rel}: says Draftly publishes to Shopify: ${s}`);
      else if (!HONEST.test(s)) problems.push(`${rel}: names Shopify without saying copy and paste: ${s}`);
    }
  }
  assert.deepEqual(problems, [], "say copy and paste (lib/publishing.ts) or add the sentence to ALLOWED with a reason");
  const stale = Object.entries(ALLOWED).flatMap(([rel, { sentences }]) => sentences.filter((l) => !used.has(`${rel}\u0000${l}`)).map((l) => `${rel}: ${l}`));
  assert.deepEqual(stale, [], "ALLOWED lists a sentence that no longer exists; remove it");
});

// The exact claims this change took off the site, in any sentence that isn't in ALLOWED.
const RETIRED_SHOPIFY: { phrase: RegExp; why: string }[] = [
  { phrase: /(WordPress|Squarespace|HubSpot|Ghost|Webflow),? (and|or) Shopify (once|need)|(WordPress and|or) Shopify on a schedule/, why: "Draftly Auto-AI can't publish to Shopify" },
  { phrase: /Live (auto-publishing|posts) to WordPress and Shopify/, why: "Draftly Auto-AI can't publish to Shopify" },
  { phrase: /Automatic publishing works with WordPress and Shopify/, why: "Draftly Auto-AI can't publish to Shopify" },
  { phrase: /publishes live only to WordPress or Shopify/, why: "Draftly Auto-AI can't publish to Shopify" },
  { phrase: /six CMSs|Publish to 6 platforms|six publishing platforms/, why: "Shopify isn't a one-click platform" },
  { phrase: /Shopify blog posts with/, why: "Shopify gets the fields ready to paste, not filled in" },
  { phrase: /(to|publishing to) WordPress, Shopify, (Ghost|Webflow)/, why: "Shopify listed among one-click platforms" },
  { phrase: /Publish to Shopify, Webflow/, why: "Shopify listed among one-click platforms" },
];

test("the retired Shopify claims stay off the site's own copy", () => {
  const hits: string[] = [];
  for (const { rel, sentences } of siteSentences()) {
    for (const { s, allowed } of sentences) {
      if (allowed) continue;
      for (const r of RETIRED_SHOPIFY) if (r.phrase.test(s)) hits.push(`${rel} (${r.why}): ${s}`);
    }
  }
  assert.deepEqual(hits, []);
});
