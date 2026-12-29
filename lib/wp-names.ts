// Old product names in homepage FAQ answers edited in WordPress (wp.draftly.blog). On 2026-12-28
// the $100 plan was renamed from Autopilot to Auto-AI, and the feature from Autopilot to Draftly
// Auto-AI (lib/automation.ts NAMES). This site doesn't edit WordPress, so, like the Shopify fixes
// in lib/publishing.ts, each fix rewrites only the old name and leaves the rest of the answer
// editable in WordPress. Once the WordPress text uses the new names, they match nothing and do
// nothing. The live answer as of 2026-12-28 is the fixture in
// lib/tools/__tests__/auto-ai-names.test.ts. Imports only files node --test can load.
import { AUTO_AI_NAME } from "./automation.ts";
import { planByTier } from "./pricing.ts";

const WP_NAME_FIXES: { from: RegExp; to: string }[] = [
  // "How many posts can I generate?": "... to $100 a month on the Autopilot plan, ..." (the plan).
  { from: /\bthe Autopilot plan\b/g, to: `the ${planByTier("autopilot").name} plan` },
  // The same answer: "Autopilot publishes live only to WordPress ..." (the feature).
  { from: /\bAutopilot (publishes|runs|writes|saves|picks)\b/g, to: `${AUTO_AI_NAME} $1` },
];

/** A WordPress answer with the old plan and feature names replaced. */
export function fixWpNames(text: string): string {
  return WP_NAME_FIXES.reduce((t, f) => t.replace(f.from, f.to), text);
}

/** Sentences that still say "Autopilot" (the word, capitalized) after the fixes. HTML tags are ignored. */
export function oldNamesLeft(text: string): string[] {
  return text
    .replace(/<[^>]*>/g, " ")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => /\bAutopilot\b/.test(s));
}

/**
 * The homepage FAQs from WordPress with fixWpNames applied to each answer. A reworded answer the
 * fixes don't match is reported with warn (console.warn: it shows in the `next build` and Vercel
 * logs), so an old name can't reach the homepage and its FAQPage JSON-LD unseen.
 */
export function fixWpFaqNames<T extends { title: string; answer: string }>(faqs: readonly T[], warn: (message: string) => void = console.warn): T[] {
  return faqs.map((f) => {
    const answer = fixWpNames(f.answer);
    for (const s of oldNamesLeft(`${f.title}\n${answer}`)) {
      warn(`[auto-ai-names] The WordPress FAQ "${f.title}" still says Autopilot: "${s}". Change it in WordPress (the plan is Auto-AI, the feature Draftly Auto-AI) or add a fix in lib/wp-names.ts.`);
    }
    return { ...f, answer };
  });
}
