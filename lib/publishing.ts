// Where Draftly publishes, written once so the pages, tables, CTAs and llms.txt all say
// the same thing. No imports, so the unit tests and build-og.mjs can load it directly
// (import it as "./publishing.ts" from files they load).
//
// Checked against the app (draftly.blog repo) on 2026-12-23:
// - One click: the post page's Publish menu connects WordPress, Ghost, Webflow, HubSpot
//   and Squarespace (src/components/PublishMenu.tsx).
// - Shopify: no store can make a new connection. On January 1, 2026 Shopify stopped
//   letting stores create the kind of custom app Draftly's old Shopify connection used,
//   and no website in production is on that connection. Draftly Auto-AI can't publish
//   to Shopify either, for the same reason.
// - The Publish menu's "Shopify (copy and paste)" item (shopify-publish "export" action,
//   _shared/post-export.ts, workstream W0) gives each field ready to paste: title, body,
//   excerpt, tags, page title, meta description, URL handle, image and alt text. This
//   wording assumes W0 is live in the app: merge it after W0, never before.
// - A Draftly app for the Shopify App Store is being built. Until it is live the site says
//   "copy and paste into Shopify today" and keeps the publishing page's title and URL
//   (wording option C, approved by Preston on 2026-12-23). On launch day, change this file,
//   AUTOPILOT_LIVE_CMS in lib/automation.ts, the overrides in lib/faq.ts and
//   components/Integrations.tsx, and the tests in lib/tools/__tests__/shopify-claims.test.ts.
// - Launch day, store-installed accounts: in v1, an account created by installing the Shopify
//   app has no MCP connector, no team invites, no password sign-in, and its sessions end after
//   24 hours (approved by Preston on 2026-12-23). Pages that say every plan connects to Claude
//   or ChatGPT through MCP (lib/decision-pages.ts, app/mcp/page.tsx, app/pricing/page.tsx) or
//   list team seats per plan are true for web accounts. A page for Shopify merchants, or the
//   "Add to Shopify" page, needs a line saying store-installed accounts don't have these yet.

/** The platforms Draftly publishes to in one click from the app. Shopify isn't one of them yet. */
export const ONE_CLICK_CMS = ["WordPress", "Webflow", "Ghost", "Squarespace", "HubSpot"] as const;

const list = (items: readonly string[], last: "and" | "or") =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} ${last} ${items[items.length - 1]}` : items.join("");

/** "WordPress, Webflow, Ghost, Squarespace or HubSpot" */
export const ONE_CLICK_OR = list(ONE_CLICK_CMS, "or");

/** "WordPress, Webflow, Ghost, Squarespace and HubSpot" */
export const ONE_CLICK_AND = list(ONE_CLICK_CMS, "and");

/**
 * Every platform a post can go to, with Shopify marked as copy and paste. Reads after
 * "publishes to", "publish it to" and "ready for".
 */
export const CMS_WITH_SHOPIFY = `${ONE_CLICK_CMS.join(", ")} or Shopify (copy and paste)`;

/** For "Publishes to" cells in comparison tables. */
export const PUBLISHES_TO = `${ONE_CLICK_AND}, plus Shopify by copy and paste`;

/** The approved short line (spec 8.2 and 8.4), for cards, captions and CTAs. */
export const SHOPIFY_TODAY = "Copy and paste into Shopify today. A Shopify app is on the way.";

/** The longer version, for FAQs, feature pages and llms.txt. */
export const SHOPIFY_NOTE =
  "Shopify works by copy and paste today: open the post, choose Publish > Shopify (copy and paste), and Draftly gives you each field ready to paste, including the meta title, meta description and slug. A Shopify app is on the way.";

/**
 * The homepage Integrations caption. The list comes from WordPress; Shopify is taken out of
 * "in one click" and gets the copy-and-paste line instead.
 */
export function integrationsCaption(titles: readonly string[]): string {
  const oneClick = titles.filter((t) => !/shopify/i.test(t));
  // An empty list from WordPress would read "Publish to  in one click"; use the app's list instead.
  return `Publish to ${list(oneClick.length ? oneClick : ONE_CLICK_CMS, "or")} in one click. ${SHOPIFY_TODAY}`;
}

/**
 * Corrections for homepage FAQ answers edited in WordPress (wp.draftly.blog) that still say
 * Draftly publishes to Shopify. Each one rewrites only the false part, so the rest of the answer
 * stays editable in WordPress. Once the WordPress text is fixed they match nothing and do nothing.
 * Live answers as of 2026-12-23 are the fixtures in lib/tools/__tests__/shopify-claims.test.ts.
 */
const WP_SHOPIFY_FIXES: { from: RegExp; to: string }[] = [
  // "Which CMS platforms does Draftly support?"
  {
    from: /direct publishing to WordPress, Shopify, Ghost, Webflow, HubSpot,? and Squarespace\./,
    to: `direct publishing to WordPress, Ghost, Webflow, HubSpot and Squarespace. ${SHOPIFY_TODAY}`,
  },
  // "How many posts can I generate?": Draftly Auto-AI can't publish to Shopify. The answer in
  // WordPress still says Autopilot; lib/wp-names.ts renames it after this fix runs.
  { from: /Autopilot publishes live only to WordPress or Shopify\b/, to: "Autopilot publishes live only to WordPress" },
];

/** A WordPress FAQ answer with the Shopify claims above corrected. */
export function fixWpShopifyClaims(answer: string): string {
  return WP_SHOPIFY_FIXES.reduce((text, f) => text.replace(f.from, f.to), answer);
}

/**
 * Sentences in a piece of WordPress text that name Shopify without saying it's copy and paste or
 * that a Shopify app is on the way. HTML tags are ignored.
 */
export function shopifySentencesLeft(text: string): string[] {
  return text
    .replace(/<[^>]*>/g, " ")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => /(?<![A-Za-z_])Shopify/i.test(s) && !/copy and paste|ready to paste|Shopify app/i.test(s));
}

/**
 * The homepage FAQs from WordPress with fixWpShopifyClaims applied. The fixes match today's
 * wording only, so if someone rewords an answer in WordPress and keeps a Shopify claim, the
 * sentence is reported with warn (console.warn: it shows in the `next build` and Vercel logs)
 * instead of slipping onto the homepage and into its FAQPage JSON-LD unseen.
 */
export function fixWpFaqs<T extends { title: string; answer: string }>(faqs: readonly T[], warn: (message: string) => void = console.warn): T[] {
  return faqs.map((f) => {
    const answer = fixWpShopifyClaims(f.answer);
    for (const s of shopifySentencesLeft(answer)) {
      warn(`[shopify-wording] The WordPress FAQ "${f.title}" still names Shopify without "copy and paste": "${s}". Change it in WordPress or add a fix in lib/publishing.ts.`);
    }
    return { ...f, answer };
  });
}
