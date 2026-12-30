import type { WPFaq } from "./graphql";
import { APP_MODELS } from "./app-models";
import { PAID_PLANS } from "./pricing";
import { BRAND_DISAMBIGUATION } from "./schema";
import { fixWpFaqs } from "./publishing";
import { fixWpFaqNames } from "./wp-names";

// Homepage questions that live in code because their answers come from data
// here (credit prices) or from the app's writing rules. The rest of the FAQ is
// edited in WordPress. A WordPress question with the same title replaces one of these.
// WordPress answers that still say Draftly publishes to Shopify are corrected here
// (lib/publishing.ts fixWpFaqs) until the WordPress text is changed, and any answer that still
// names Shopify without "copy and paste" is reported in the build log. Answers that still use the
// old Autopilot name get the new names the same way (lib/wp-names.ts fixWpFaqNames), after the
// Shopify fixes, which match the old wording.

const defaultModel = APP_MODELS.find((m) => m.note?.startsWith("default")) ?? APP_MODELS[0];
const premium = Math.max(...APP_MODELS.map((m) => m.credits));
const budgetCredits = Math.min(...APP_MODELS.map((m) => m.credits));
const budget = APP_MODELS.filter((m) => m.credits === budgetCredits).map((m) => m.name);
const budgetList = budget.length > 1 ? `${budget.slice(0, -1).join(", ")} and ${budget[budget.length - 1]}` : budget[0];
const starter = PAID_PLANS[0];
const starterCredits = starter.credits.replace(/ credits.*/, "");
const starterPosts = starter.posts.replace(/\D+/g, "");

export const CODE_FAQS: WPFaq[] = [
  {
    // "Draftly" is shared with Draft.ly and a WordPress theme; this answers "draftly ai" searches directly.
    title: "Is this the same Draftly as Draft.ly or the WordPress theme?",
    // /login, not the bare address: the app shows signup on every other logged-out path.
    answer: `No. ${BRAND_DISAMBIGUATION} Sign in at app.draftly.blog/login.`,
  },
  {
    // Credit prices: model_catalog and credit_costs in production, mirrored in lib/app-models.ts.
    title: "How far do my credits go?",
    answer:
      `A post on the default model, ${defaultModel.name}, uses ${defaultModel.credits} credits, so ${starter.name}'s ` +
      `${starterCredits} monthly credits cover about ${starterPosts} posts. Premium models such as Claude Opus 5.5 and ` +
      `GPT 5.5 use ${premium} credits a post, about ${(premium / defaultModel.credits).toFixed(1)} times as much, and ` +
      `${budgetList} ${budget.length > 1 ? "use" : "uses"} ${budgetCredits}. An AI image inside a post costs 53 credits. The pricing page lists every cost.`,
  },
  {
    // What the app actually does: the no_fabrication and attribution prompt rules
    // (supabase/functions/_shared/writing-rules.ts) and the unsourced_numbers and
    // link_unlisted_external checks with one repair call (_shared/post-checks.ts).
    title: "Are the facts checked?",
    answer:
      "Draftly tells the writer never to invent statistics, studies, quotes or details about your business, and to " +
      "name the source of any figure in the sentence that uses it. After the draft is written, a checker compares " +
      "the figures in the post with the news story and site material the writer was given, and flags links to " +
      "outside pages that weren't among those sources. Draftly makes one repair pass on anything flagged. The checker " +
      "can't confirm that every sentence is true, so read the post before you publish.",
  },
];

/** WordPress FAQs followed by the code ones, without repeating a question. */
export function withCodeFaqs(wp: WPFaq[]): WPFaq[] {
  const titles = new Set(wp.map((f) => f.title.trim().toLowerCase()));
  const fixed = fixWpFaqNames(fixWpFaqs(wp));
  return [...fixed, ...CODE_FAQS.filter((f) => !titles.has(f.title.trim().toLowerCase()))];
}
