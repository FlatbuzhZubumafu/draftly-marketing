import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  CLIENT_SETUP,
  FREE_PLAN_LINE,
  FREE_POST_LINE,
  MCP_CLIENTS,
  PLUGIN_PLAN_LINE,
  PLUGIN_PLAN_TOOLS,
  PUBLISH_LINE,
  SETTINGS_CHANGE_LINE,
  SETTINGS_LINE,
  TOOLS,
  TOOLS_SUMMARY,
  clientSetupText,
  toolPlans,
  toolsOfKind,
} from "../../mcp.ts";
import {
  AUTOPILOT_CREDITS_NOTE,
  AUTOPILOT_LIMITS,
  AUTOPILOT_LIVE_CMS,
  AUTOPILOT_RULES,
  AUTO_MODE_RULES,
} from "../../automation.ts";
import { OG_IMAGES } from "../../og-images.ts";
import { FIRST_POST_TIME } from "../../site.ts";

// Public claims checked against the app (draftly.blog repo, origin/main b86299d).
// When the app changes one of these facts, change the copy and this test together.

const ROOT = join(import.meta.dirname, "..", "..", "..");

// ---- The connector's tools ----

// supabase/functions/_shared/mcp-auth.ts MCP_TOOL_ACCESS: the tools production's mcp/index.ts
// registers. Add a tool here, and to TOOLS, when the app that serves it ships.
// get_account_status comes with the app's MCP connector 1.1.0 ('account' class).
const APP_TOOL_ACCESS: Record<string, "editor" | "free" | "paid" | "account"> = {
  get_brand_context: "editor",
  check_copy: "editor",
  edit_copy: "editor",
  detect_ai_writing: "editor",
  start_brand_setup: "editor",
  import_brand_memory: "editor",
  update_brand_rules: "editor",
  list_posts: "free",
  get_post: "free",
  find_topics: "free",
  add_keywords: "free",
  get_writing_brief: "free",
  check_draft: "free",
  save_draft: "free",
  preview_brand_voice: "free",
  research_keyword: "paid",
  get_serp: "paid",
  get_domain_overview: "paid",
  get_competitors: "paid",
  get_keyword_gap: "paid",
  get_backlinks_summary: "paid",
  list_accounts: "account",
  switch_account: "account",
  get_account_status: "account",
};

test("the public tool list matches the app's tools, each listed once", () => {
  const names = TOOLS.map((t) => t.name);
  assert.equal(new Set(names).size, names.length, "a tool is listed twice");
  assert.deepEqual([...names].sort(), Object.keys(APP_TOOL_ACCESS).sort());
  assert.equal(TOOLS.length, Object.keys(APP_TOOL_ACCESS).length);
});

test("tool plans follow the app's access classes", () => {
  for (const t of TOOLS) {
    const access = APP_TOOL_ACCESS[t.name];
    assert.equal(t.access, access, `${t.name} access class`);
    if (access === "paid") {
      assert.notEqual(t.plan, "free", `${t.name} is a live SEO data tool`);
      assert.equal(t.data, true, `${t.name} uses a data call`);
    } else if (t.name === "edit_copy") {
      // An Edit is a counted generation that can't be the free one (free-generation-kinds.ts).
      assert.notEqual(t.plan, "free");
    } else if (t.name === "add_keywords") {
      // site-keywords.ts keywordImportAllowed refuses below Solopreneur.
      assert.equal(t.plan, "solopreneur");
    } else {
      assert.equal(t.plan, "free", `${t.name} works on Free`);
    }
  }
  // Marketplace (WordPress plugin) plans reach the "editor" class, plus the "account" class that
  // every plan reaches (mcp-auth.ts mcpTierDenial returns null for 'account' first).
  const pluginNames = Object.keys(APP_TOOL_ACCESS).filter((n) => APP_TOOL_ACCESS[n] === "editor" || APP_TOOL_ACCESS[n] === "account");
  assert.deepEqual([...PLUGIN_PLAN_TOOLS].sort(), pluginNames.sort());
  for (const name of pluginNames) assert.ok(PLUGIN_PLAN_LINE.includes(name), `plugin line names ${name}`);
  assert.match(PLUGIN_PLAN_LINE, /^WordPress plugin plans get the brand and copy tools only: /);
  assert.doesNotMatch(PLUGIN_PLAN_LINE, /research_keyword|save_draft|list_posts/);
});

// The plan names on /mcp and in llms.txt come from lib/pricing.ts PLANS. The $100 plan is Auto-AI
// (Preston, 2026-12-28); keyword gaps and backlinks are on it only (mcp-auth.ts, seo_data_tiers).
test("tool plan labels read the plan names from lib/pricing.ts", () => {
  assert.equal(toolPlans("free"), "Every plan, including Free");
  assert.equal(toolPlans("solopreneur"), "Every paid plan");
  assert.equal(toolPlans("growth"), "Growth, Auto-AI");
  assert.equal(toolPlans("autopilot"), "Auto-AI");
  assert.deepEqual(TOOLS.filter((t) => t.plan === "autopilot").map((t) => t.name).sort(), ["get_backlinks_summary", "get_keyword_gap"]);
});

test("the tool summary says what changes settings and that nothing publishes", () => {
  assert.deepEqual(toolsOfKind("settings").map((t) => t.name).sort(), ["add_keywords", "import_brand_memory", "switch_account", "update_brand_rules"]);
  assert.equal(toolsOfKind("read").length + toolsOfKind("draft").length + toolsOfKind("settings").length, TOOLS.length);
  assert.ok(TOOLS_SUMMARY.startsWith(`${Object.keys(APP_TOOL_ACCESS).length} tools.`));
  assert.match(TOOLS_SUMMARY, /None of them publishes or changes your website\./);
  assert.match(TOOLS_SUMMARY, /brand memory, brand rules, your keyword list/);
  assert.match(PUBLISH_LINE, /saves drafts/);
  assert.match(PUBLISH_LINE, /publishes it from Draftly/);
  assert.match(SETTINGS_LINE, /no undo button/);
  assert.equal(TOOLS.find((t) => t.name === "get_account_status")?.does, "Your plan, credits and connections at a glance.");
  // Auto mode reads brand settings, not the keyword list.
  assert.match(SETTINGS_LINE, /Your keyword list steers topic ideas\./);
  assert.doesNotMatch(SETTINGS_LINE, /keyword list steer every post/);
  // switch_account has no preview or apply step (mcp/index.ts).
  assert.match(SETTINGS_CHANGE_LINE, /Switching accounts happens right away, with no preview\./);
  assert.doesNotMatch(SETTINGS_CHANGE_LINE, /Each of those returns a preview/);
});

test("Free gets one free generation, shared by the app and the connector", () => {
  assert.match(FREE_POST_LINE, /one free post in total, shared by the Draftly app and the connector/);
  assert.ok(FREE_PLAN_LINE.startsWith(FREE_POST_LINE));
  assert.match(FREE_PLAN_LINE, /edit_copy and the live SEO data tools need a paid plan/);
  assert.doesNotMatch(FREE_PLAN_LINE, /one more|edit_copy on your free monthly credits/);
});

test("setup steps exist for exactly the apps the site names", () => {
  assert.deepEqual(CLIENT_SETUP.map((c) => c.client), [...MCP_CLIENTS]);
  for (const c of CLIENT_SETUP) assert.ok(c.steps.length >= 2, `${c.name} has steps`);
  for (const name of ["Grok", "OpenClaw", "Hermes"]) {
    assert.ok(!MCP_CLIENTS.some((c) => c.includes(name)), `${name} has no setup steps`);
  }
  const text = clientSetupText();
  assert.match(text, /### ChatGPT\n\n1\. Open Plugins, click \+ and choose Add custom MCP server\./);
  assert.match(text, /claude mcp add --transport http draftly https:\/\/app\.draftly\.blog\/mcp/);
  assert.doesNotMatch(text, /\*\*/);
});

// ---- Draftly Auto-AI and WordPress auto mode ----

test("Draftly Auto-AI limits match the app's velocity governor", () => {
  // _shared/publish-velocity.ts VELOCITY: START_PER_WEEK 1, ABSOLUTE_MAX_PER_WEEK 7, ABSOLUTE_MAX_PER_DAY 2.
  assert.deepEqual({ ...AUTOPILOT_LIMITS }, { startPerWeek: 1, maxPerWeek: 7, maxPerDay: 2 });
  // publish-gate.ts LIVE_MODES also has Shopify, but no store can connect to Shopify right now
  // (lib/publishing.ts), so the site names WordPress only. shopify-claims.test.ts has the rest.
  assert.deepEqual([...AUTOPILOT_LIVE_CMS], ["WordPress"]);
});

test("the Draftly Auto-AI rules name every condition on live publishing", () => {
  assert.match(AUTOPILOT_RULES, /^Draftly Auto-AI runs only on the posting schedules you turn on\./);
  assert.match(AUTOPILOT_RULES, /only while Search Console is connected and syncing/);
  assert.match(AUTOPILOT_RULES, /saved as a draft/);
  assert.match(AUTOPILOT_RULES, /start at 1 a week/);
  assert.match(AUTOPILOT_RULES, /never goes above 7 a week or 2 a day/);
  // publish-velocity.ts counts every new post on the site, by any author, against the weekly limit.
  assert.match(AUTOPILOT_RULES, /counts every new post on the site, including ones you publish yourself/);
  assert.match(AUTOPILOT_RULES, /fails a check is held as a draft/);
  assert.match(AUTOPILOT_CREDITS_NOTE, /not how many posts Draftly Auto-AI publishes/);
});

test("the auto mode rules say it is opt-in and what it never changes", () => {
  // Outside the plugin, its feature is "WordPress auto mode", so it can't be mistaken for Draftly Auto-AI.
  assert.match(AUTO_MODE_RULES, /^WordPress auto mode is off until a WordPress administrator turns it on/);
  assert.match(AUTO_MODE_RULES, /never edits pages, never adds links, never deletes a sentence/);
  assert.match(AUTO_MODE_RULES, /never rewrites an SEO title or description you already have/);
  assert.match(AUTO_MODE_RULES, /already rank .* only get a missing SEO title or description/);
  assert.match(AUTO_MODE_RULES, /revision you can revert/);
  // editor-guards.ts fullChangeProblem: Full drops edits that change a number or add a name, dash, negation or absolute.
  assert.match(AUTO_MODE_RULES, /Full also applies most other sentence edits Optimize suggests\. It skips any edit that changes a number/);
  assert.doesNotMatch(AUTO_MODE_RULES, /Full also applies the other sentence edits/);
});

// ---- Claims that must not come back ----

const RETIRED: { phrase: RegExp; why: string }[] = [
  { phrase: /About 333 posts a month/, why: "credit capacity read as posts published (use \"Credits for about 333 posts\")" },
  { phrase: /scope="col">Posts a month</, why: "post counts are what credits cover (use \"Posts your credits cover a month\")" },
  { phrase: /Your blog runs on a schedule|a blog that runs on a schedule/, why: "Draftly Auto-AI runs only on schedules you turn on" },
  { phrase: /published on your schedule/, why: "Draftly Auto-AI runs only on schedules you turn on and publishes live only with Search Console" },
  { phrase: /actually ranks/i, why: "no ranking evidence" },
  { phrase: /voice, with no made-up stats/, why: "the fact checker can't confirm every figure" },
  { phrase: /No invented numbers|it stays out of the post/, why: "the checker flags unsourced figures; it can't promise none get through" },
  { phrase: /OpenClaw|Hermes Agent/, why: "no setup docs for these apps" },
  { phrase: /Grok, Cursor/, why: "Grok in a works-with list; no setup docs" },
  { phrase: /which publishes to six CMSs|connect to Draftly, which publishes/, why: "the connector never publishes" },
  { phrase: /write one more with it, free|one more, free/i, why: "Free has one free generation in total" },
  { phrase: /edit_copy on your free monthly credits/, why: "edit_copy needs a paid plan" },
  { phrase: /free post includes 2 rewrites|2 free on your first post/, why: "rewrites use the one free generation" },
  { phrase: /optimize up to 5 posts/i, why: "Optimize on Free uses the one free generation, which it can't be" },
  // An Edit (editor_edit) counts against Free's one generation and can never be the first one
  // (free-generation-kinds.ts FIRST_KINDS = post, mcp_post), so Edit needs a paid plan.
  { phrase: /Every plan\. The score comes with Check and the fix with Edit|Every plan, priced per run in credits/, why: "Edit needs a paid plan" },
  { phrase: /this same check, then Edit rewrites|Then Edit rewrites only the flagged sentences/, why: "Edit needs a paid plan" },
  { phrase: /cta: "Free first post\. No credit card\.", button: "Fix the flagged sentences"/, why: "fixing needs a paid plan" },
  { phrase: /fixes posts across your site on its own/, why: "auto mode is opt-in" },
  { phrase: /Each of those returns a preview first/, why: "switch_account switches at once, with no preview" },
  { phrase: /plugin plans get the copy tools only/, why: "plugin plans get the brand and copy tools plus the account tools" },
  { phrase: /ready to publish\." \}|saved to Draftly, ready to publish/, why: "a person publishes from Draftly" },
  { phrase: /one to two minutes|1 to 2 minutes|1-2 minutes|(about|in|under) 60 seconds/i, why: "the first post takes about 2 to 3 minutes (FIRST_POST_TIME in lib/site.ts)" },
];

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

test("retired claims stay off the site's own copy", () => {
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d)));
  assert.ok(files.length > 50, "found the source files");
  const hits: string[] = [];
  for (const file of files) {
    // Comments may quote a retired claim to explain it. JSX text wraps across lines, so
    // the rest is joined into one line before matching.
    const text = readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
      .map((line) => line.trim())
      .join(" ");
    for (const r of RETIRED) {
      if (r.phrase.test(text)) hits.push(`${relative(ROOT, file)} (${r.why})`);
    }
  }
  assert.deepEqual(hits, []);
});

// The first post's wait. QA timed about 150 seconds from a pasted URL to the post (2026-12-23,
// new-user-flow M3). The app's setup screen said "about 60 seconds" and this site "one to two
// minutes"; both should say about 2 to 3 minutes. The retired list above keeps the old times out.
test("the site gives the first post's wait as about 2 to 3 minutes", () => {
  assert.equal(FIRST_POST_TIME, "about 2 to 3 minutes");
  const read = (...p: string[]) => readFileSync(join(ROOT, ...p), "utf8");
  assert.match(read("app", "page.tsx"), /SEO-ready post in your brand's voice in \$\{FIRST_POST_TIME\}\./, "homepage CTA band");
  assert.match(read("lib", "product-shots.ts"), /SEO score out, in \$\{FIRST_POST_TIME\}\./, "homepage showcase caption");
  assert.match(
    read("app", "blog-writing-service", "page.tsx"),
    /label: "Time to a first draft",[^}]*draftly: FIRST_POST_TIME\b/,
    "the blog writing service table",
  );
});

// Raster images with claims baked in: the old connector diagram (Grok, OpenClaw and Hermes Agent,
// with Draftly publishing for them), the share cards built from it, and the share card made from
// an old screenshot of the plan cards (outlines on Free, 8 AI models), and a dashboard shot with the
// app's launchpad showing OpenClaw and Hermes Agent logos. Delete a file from this list
// only after it is rebuilt from a source that shows what the app does today.
const RETIRED_IMAGES = [
  "public/images/mcp-connections.png",
  "public/images/product/guide-thumb-mcp.webp",
  "public/images/og/mcp.jpg",
  "public/images/og/feature-mcp.jpg",
  "public/images/og/feature-keyword-research.jpg",
  "public/images/og/pricing.jpg",
  "public/images/product/feature-dashboard-connect.webp",
];

test("the raster images that showed agents publishing are gone", () => {
  for (const f of RETIRED_IMAGES) {
    assert.equal(existsSync(join(ROOT, f)), false, `${f} should be deleted`);
  }
});

test("every share image entry points at a file that exists and isn't retired", () => {
  for (const [path, { file, alt }] of Object.entries(OG_IMAGES)) {
    const rel = `public/images/og/${file}`;
    assert.ok(!RETIRED_IMAGES.includes(rel), `${path} uses ${file}, a retired image`);
    assert.ok(existsSync(join(ROOT, rel)), `${path}: ${rel} is missing`);
    assert.doesNotMatch(alt, /Grok|OpenClaw|Hermes|published on your schedule|which publishes/, `${path} alt`);
  }
});

const demoCaptions = () => readFileSync(join(ROOT, "public", "videos", "draftly-demo.en.vtt"), "utf8");
/** The words of every caption cue, in order, joined into one line. */
const captionText = (vtt: string) =>
  vtt.split(/\n\n+/).filter((cue) => cue.includes("-->")).map((cue) => cue.split("\n").slice(2).join(" ")).join(" ");

test("the demo video's captions make no ranking promise", () => {
  // "actually ranks and" was cut from the narrated demo (audio, captions and on-screen text) on 2026-12-22.
  const vtt = demoCaptions();
  assert.doesNotMatch(vtt, /\branks?\b/i);
  assert.match(vtt, /to create content that reads well\./);
});

test("the demo video's captions don't say SEO and GEO are already done", () => {
  // ", with your SEO and GEO optimizations already in place" was cut from scene 6 of the narrated demo
  // (audio, captions, and the "SEO ready"/"GEO ready" badges in both cuts) on 2026-12-23.
  const vtt = demoCaptions();
  assert.doesNotMatch(vtt, /\bGEO\b|optimi[sz]ations?|already in place/i);
  assert.match(vtt, /When you like what it wrote, it's ready to launch\.\n/);
});

test("VideoSection's transcript matches the demo video's captions word for word", () => {
  const src = readFileSync(join(ROOT, "components", "VideoSection.tsx"), "utf8");
  const block = src.match(/const TRANSCRIPT = \[([\s\S]*?)\]\.join\(" "\);/);
  assert.ok(block, "TRANSCRIPT array not found in VideoSection.tsx");
  const transcript = [...block[1].matchAll(/^\s*"((?:[^"\\]|\\.)*)",?\s*$/gm)].map((m) => m[1]).join(" ");
  assert.equal(transcript, captionText(demoCaptions()));
});

test("nothing renders VideoSection until someone decides to put it back on a page", () => {
  // The owner took the demo off the homepage in #108 (it didn't explain Draftly well). Its unbacked claims
  // were cut on 2026-12-22 and 2026-12-23 (see the tests above), so they no longer block it, but showing it
  // again is the owner's call: delete this test in the change that imports VideoSection.
  const files = ["app", "components", "lib"].flatMap((d) => sourceFiles(join(ROOT, d)));
  const importers = files.filter((f) => !f.endsWith("VideoSection.tsx") && /from\s+["'][^"']*VideoSection["']/.test(readFileSync(f, "utf8")));
  assert.deepEqual(importers.map((f) => relative(ROOT, f)), []);
});

test("the compact connector diagram puts no hidden labels inside card links", () => {
  // In a ThumbCard the diagram sits inside the card's link. Hidden labels would still be anchor text.
  const src = readFileSync(join(ROOT, "components", "ConnectorDiagram.tsx"), "utf8");
  assert.doesNotMatch(src, /compact \? "hidden"/);
  assert.match(src, /\{!compact && \(\s*<span className="text-xs font-medium text-center leading-tight"/);
});
