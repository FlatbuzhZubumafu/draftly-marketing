// The Draftly MCP connector: its URL, its tools and its setup steps. Used by /mcp,
// the pricing page and /llms.txt so all of them list the same things. Imports only
// lib/pricing.ts (as "./pricing.ts", which node --test can load), for plan names, so
// the unit tests can load it directly.
//
// The tool list mirrors the app (draftly.blog repo, origin/main b86299d):
// supabase/functions/mcp/index.ts registers 23 tools, and _shared/mcp-auth.ts
// MCP_TOOL_ACCESS sets who may call each one. List a new tool here only once the
// app that serves it is in production. get_account_status is the 24th: it ships
// with the app's MCP connector 1.1.0 (2026-12-22 connector work, 'account' class).
// It sits in its own commit on this branch so it can be reverted if that deploy
// slips. Free-plan rules come from
// _shared/free-generation-kinds.ts: one free generation per account, shared by the
// app, edit_copy and the connector, and only a first post (app or save_draft) can
// use it. If the app's list changes, change TOOLS and lib/tools/__tests__/claims.test.ts.
import { PAID_PLANS, planByTier, type PlanTier } from "./pricing.ts";

export const MCP_URL = "https://app.draftly.blog/mcp";

/**
 * The cheapest plan that includes a tool, by its tier id (lib/pricing.ts PLANS). "free" tools work on
 * every plan. The names people read come from PLANS (toolPlans), so a plan rename changes them.
 */
export type McpPlan = PlanTier;

/**
 * What a tool does to your account:
 * - read: only reads (the SEO data tools also use a data call).
 * - draft: briefs, checks, edits or saves a draft, and may spend credits.
 * - settings: changes a Draftly setting (brand memory, brand rules, your keyword list, which account the tools use).
 * No tool publishes or changes your website.
 */
export type McpToolKind = "read" | "draft" | "settings";

/**
 * Who may call a tool, copied from the app's _shared/mcp-auth.ts MCP_TOOL_ACCESS:
 * - editor: every plan, including WordPress plugin (marketplace) plans.
 * - free: every main plan, Free included; not plugin plans.
 * - paid: main paid plans (the live SEO data tools).
 * - account: always allowed (choosing an account can't depend on its plan).
 */
export type McpAccess = "editor" | "free" | "paid" | "account";

export type McpTool = { name: string; does: string; plan: McpPlan; kind: McpToolKind; access: McpAccess; data?: boolean };

export const TOOLS: McpTool[] = [
  { name: "get_account_status", does: "Your plan, credits and connections at a glance.", plan: "free", kind: "read", access: "account" },
  { name: "get_brand_context", does: "Your brand voice, tone sliders, audience, vocabulary, writing samples, term rules and which writing rules are on, for each website.", plan: "free", kind: "read", access: "editor" },
  { name: "start_brand_setup", does: "First-time setup: shows which brand settings are empty and the checklist your AI follows to bring over what it already knows about your brand.", plan: "free", kind: "read", access: "editor" },
  { name: "import_brand_memory", does: "Adds your AI's notes on your brand (memory, instructions, style guides) to Draftly's brand memory. It returns a before and after first, and saves when your AI sends it again to apply, so ask to see the preview. Never overwrites, and you can undo it from the Brand memory panel.", plan: "free", kind: "settings", access: "editor" },
  { name: "update_brand_rules", does: "Adds or removes term rules (write \"water heater\", never \"hot water unit\"), switches writing rules on or off and sets your voice sliders. It returns a preview first and saves when your AI sends it again to apply. There is no undo button, so read the preview. Free.", plan: "free", kind: "settings", access: "editor" },
  { name: "add_keywords", does: "Adds keywords to your website's keyword list in Draftly, which topic ideas draw from first. Returns a preview first. Saving looks up search volume and difficulty, which uses data calls.", plan: "solopreneur", kind: "settings", access: "free", data: true },
  { name: "preview_brand_voice", does: "Writes the same short opening twice, with your brand voice and with none, so you can see what your voice settings change. Try slider values before saving them. Saves nothing. Free, 20 a day.", plan: "free", kind: "read", access: "free" },
  { name: "list_posts", does: "Your recent Draftly posts with status, word count, SEO score and human-voice score.", plan: "free", kind: "read", access: "free" },
  { name: "get_post", does: "One post in full: body, meta title, meta description, slug and keywords.", plan: "free", kind: "read", access: "free" },
  { name: "find_topics", does: "Your topic pipeline, suggested topics, your keyword list and newsroom articles ranked by brand relevance.", plan: "free", kind: "read", access: "free" },
  { name: "research_keyword", does: "Search volume, difficulty, intent, cost per click, 12-month trend and related keywords.", plan: "solopreneur", kind: "read", access: "paid", data: true },
  { name: "get_serp", does: "Google's live first page for a query, People Also Ask questions, related searches and SERP features.", plan: "growth", kind: "read", access: "paid", data: true },
  { name: "get_domain_overview", does: "Organic keyword counts by ranking position and estimated traffic for any domain.", plan: "growth", kind: "read", access: "paid", data: true },
  { name: "get_competitors", does: "The domains competing with a site for the same keywords.", plan: "growth", kind: "read", access: "paid", data: true },
  { name: "get_keyword_gap", does: "Keywords a competitor ranks for that your site does not.", plan: "autopilot", kind: "read", access: "paid", data: true },
  { name: "get_backlinks_summary", does: "Backlinks, referring domains, domain rank and spam score for any domain.", plan: "autopilot", kind: "read", access: "paid", data: true },
  { name: "get_writing_brief", does: "Everything your AI needs to write for your brand: voice, rules, facts, sources and links. Free.", plan: "free", kind: "draft", access: "free" },
  { name: "check_draft", does: "Draftly checks your AI's draft and lists the sentences to fix: rule checks free, reader-quality check 3 credits.", plan: "free", kind: "draft", access: "free" },
  { name: "save_draft", does: "Saves the post to your Draftly account as a draft; marked ready only if it passed its last check. Never publishes. On Free, a new post here is your one free post, unless you already wrote it in the app.", plan: "free", kind: "draft", access: "free" },
  { name: "check_copy", does: "Checks copy you already have against your Draftly writing rules plus a readability review. Returns SEO, human-voice and readability scores and the sentences to fix. 2 credits per 1,000 words (minimum 2).", plan: "free", kind: "draft", access: "editor" },
  { name: "edit_copy", does: "Fixes only the sentences that break a rule or read badly. Keeps numbers, quotes and links as written and never adds facts. Nothing is published. 2 credits per 1,000 words on the default model, more on premium models.", plan: "solopreneur", kind: "draft", access: "editor" },
  { name: "detect_ai_writing", does: "Scores how machine-written copy reads (0 to 100) and lists the sentences to rewrite, with the reasons. Free, no credits.", plan: "free", kind: "read", access: "editor" },
  { name: "list_accounts", does: "The Draftly accounts you belong to and which one the tools use now.", plan: "free", kind: "read", access: "account" },
  { name: "switch_account", does: "Changes which Draftly account the tools use, for this and later chats.", plan: "free", kind: "settings", access: "account" },
];

export const toolsOfKind = (kind: McpToolKind) => TOOLS.filter((t) => t.kind === kind);
export const READ_ONLY_TOOL_COUNT = toolsOfKind("read").length;

const namesWithAccess = (access: McpAccess) => TOOLS.filter((t) => t.access === access).map((t) => t.name);
const joinAnd = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/**
 * The tools a WordPress plugin plan can call. mcp-auth.ts mcpTierDenial: marketplace plans get
 * the "editor" class (brand and copy tools) plus the "account" class, which every plan gets.
 */
export const PLUGIN_PLAN_TOOLS = [...namesWithAccess("editor"), ...namesWithAccess("account")];

/** Plugin plans, in one plain line for /mcp and /llms.txt. */
export const PLUGIN_PLAN_LINE =
  `WordPress plugin plans get the brand and copy tools only: ${namesWithAccess("editor").join(", ")}. ` +
  `Like every plan, they can also use ${joinAnd(namesWithAccess("account"))}.`;

/** What the tools can and can't do, in plain sentences, for /mcp and /llms.txt. */
export const TOOLS_SUMMARY =
  `${TOOLS.length} tools. ${READ_ONLY_TOOL_COUNT} only read. ${toolsOfKind("draft").length} brief, check, edit or save drafts. ` +
  `${toolsOfKind("settings").length} change your Draftly settings: brand memory, brand rules, your keyword list and which account the tools use. ` +
  "None of them publishes or changes your website.";

/** Who publishes. */
export const PUBLISH_LINE =
  "The connector saves drafts to your Draftly account. A person reviews each one and publishes it from Draftly.";

/**
 * Brand-rule and brand-memory changes steer later posts, so say so. They land in the website's
 * brand settings, which the writer and the Editor (and so WordPress auto mode) read. The keyword
 * list feeds topic ideas; auto mode doesn't read it.
 */
export const SETTINGS_LINE =
  "Brand rules and brand memory steer every post Draftly writes afterwards, including Draftly Auto-AI posts, and the edits WordPress auto mode makes. Your keyword list steers topic ideas. Changes are previewed first. A brand memory import can be undone. A brand rule change has no undo button.";

/**
 * Which settings tools preview and which act at once. import_brand_memory, update_brand_rules and
 * add_keywords return a preview and save on a second call with apply; switch_account switches at
 * once (mcp/index.ts registers it with no apply step).
 */
export const SETTINGS_CHANGE_LINE =
  "It can change Draftly settings: your brand memory, brand rules, keyword list and which account the tools use. Brand memory, brand rules and keyword changes return a preview first, and your AI saves the change when it sends it again to apply, so ask it to show you the preview. Switching accounts happens right away, with no preview.";

/** "Bring your own AI", in one plain line for /mcp and /llms.txt. */
export const BYO_AI_LINE =
  "Bring your own AI: your own Claude or ChatGPT can write the post on your existing subscription. Draftly briefs it, checks the draft and saves it to your account as a draft, and the checks cost a few credits.";

/** The Free plan's one free generation (free-generation-kinds.ts), as the connector sees it. */
export const FREE_POST_LINE =
  "Free includes one free post in total, shared by the Draftly app and the connector. Write it in the app or with your own AI, not both.";

/** What the Free plan gets from the connector, in one plain line for /mcp, /pricing and /llms.txt. */
export const FREE_PLAN_LINE = `${FREE_POST_LINE} On Free your AI can still read your brand voice, posts and topics and run checks on your free monthly credits. edit_copy and the live SEO data tools need a paid plan.`;

/**
 * Plain-language plan coverage for a tool: "Every plan, including Free", "Every paid plan", or the
 * names of the paid plans from the tool's plan up ("Growth, Auto-AI"), from lib/pricing.ts PLANS.
 */
export function toolPlans(plan: McpPlan): string {
  if (plan === "free") return `Every plan, including ${planByTier("free").name}`;
  const from = PAID_PLANS.findIndex((p) => p.tier === plan);
  if (from === -1) throw new Error(`lib/pricing.ts PAID_PLANS has no plan with tier "${plan}"`);
  return from === 0 ? "Every paid plan" : PAID_PLANS.slice(from).map((p) => p.name).join(", ");
}

/** The AI apps the site has setup steps for. Only list an app here with steps in CLIENT_SETUP. */
export const MCP_CLIENTS = ["Claude", "ChatGPT", "Cursor", "Claude Code"] as const;

/**
 * Setup steps, one list per app, as plain text with **bold** for menu names. /mcp renders them and
 * /llms.txt prints them, so the two can't disagree. ChatGPT's steps were updated to its current menus
 * on 2026-10-15; the app's launch email (announcement.ts) still has the older "Apps & Connectors" steps.
 */
export const CLIENT_SETUP: { name: string; client: (typeof MCP_CLIENTS)[number]; steps: string[]; code?: string; codeAfterStep?: number }[] = [
  {
    name: "Claude (Web and Desktop App)",
    client: "Claude",
    steps: [
      "Open **Customize**, then **Connectors**, then click **+ Add**.",
      "Name it Draftly and paste the connector URL. Click **Add**.",
      "Click **Connect**, sign in to Draftly and approve the connection.",
      "Start a new chat and ask Claude to use Draftly.",
    ],
  },
  {
    name: "ChatGPT",
    client: "ChatGPT",
    steps: [
      "Open **Plugins**, click **+** and choose **Add custom MCP server**.",
      "Paste the connector URL and choose OAuth sign-in.",
      "Sign in to Draftly and approve the connection.",
    ],
  },
  {
    name: "Cursor",
    client: "Cursor",
    steps: [
      "Open **Settings**, then the MCP section, and add a new server. Or add this to `~/.cursor/mcp.json`:",
      "Cursor opens Draftly's sign-in page. Approve the connection.",
    ],
    code: `{
  "mcpServers": {
    "draftly": { "url": "${MCP_URL}" }
  }
}`,
    codeAfterStep: 0,
  },
  {
    name: "Claude Code",
    client: "Claude Code",
    steps: [
      "Run this in your terminal:",
      "In Claude Code, type `/mcp`, pick draftly and choose **Authenticate**. Your browser opens Draftly's sign-in page.",
    ],
    code: `claude mcp add --transport http draftly ${MCP_URL}`,
    codeAfterStep: 0,
  },
];

/** CLIENT_SETUP as plain text (no markdown markers) for /llms.txt. */
export function clientSetupText(): string {
  const plain = (s: string) => s.replace(/\*\*/g, "");
  return CLIENT_SETUP.map((c) => {
    const lines = c.steps.flatMap((s, i) => {
      const out = [`${i + 1}. ${plain(s)}`];
      if (c.code && c.codeAfterStep === i) out.push("", "```", c.code, "```", "");
      return out;
    });
    return [`### ${c.name}`, "", ...lines].join("\n");
  }).join("\n\n");
}
