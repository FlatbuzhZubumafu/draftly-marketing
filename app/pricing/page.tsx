import type { Metadata } from "next";
import { pageImages } from "@/lib/og";
import { APP_MODELS, APP_MODEL_COUNT } from "@/lib/app-models";
import { ProviderLogo } from "@/components/ProviderLogo";
import { READER_QUALITY_EVIDENCE } from "@/lib/ruleCheck";
import { getHomepageData } from "@/lib/graphql";
import { Header } from "@/components/Header";
import { TrackView } from "@/components/TrackView";
import { SiteUrlForm } from "@/components/SiteUrlForm";
import { Footer } from "@/components/Footer";
import { AccentText } from "@/components/AccentText";
import { PricingPlans } from "@/components/PricingPlans";
import { PlanCompare } from "@/components/PlanCompare";
import { BILLING_TERMS_HREF, CANCEL_NOTE, PAID_PLANS, SITE_ADDON, TEAM_NOTE, paidPostCounts, paidPriceList, planByTier } from "@/lib/pricing";
import { FaqList, faqJsonLd, type Faq } from "@/components/ArticleParts";
import { jsonLdHtml, softwareApplicationJsonLd } from "@/lib/schema";
import { AUTOPILOT_CREDITS_NOTE, AUTOPILOT_RULES } from "@/lib/automation";
import { FREE_POST_LINE, PUBLISH_LINE } from "@/lib/mcp";
import { ConnectorDiagram } from "@/components/ConnectorDiagram";
import { ONE_CLICK_AND, SHOPIFY_TODAY } from "@/lib/publishing";

export const revalidate = 3600;

const TITLE = `Draftly Pricing: Free, ${paidPriceList()} Plans`;
const DESCRIPTION = `Your first Draftly post is free. Paid plans run ${paidPriceList()} a month for about ${paidPostCounts()} blog posts written in your brand's voice.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/pricing" },
  ...pageImages("/pricing", { title: TITLE, description: DESCRIPTION, type: "website", url: "/pricing" }),
};

const EVERY_PLAN = [
  {
    title: "Brand Voice and Memory",
    body: "Draftly reads your site, then you tune tone sliders, vocabulary and writing samples. It learns from the feedback you give on each post.",
  },
  {
    title: "Newsroom Topics",
    body: "Your industry's RSS feeds and news, turned into blog topics for your site every day.",
  },
  {
    title: "Human-Voice Score",
    body: "Every post gets a 0 to 100 score from a 13-point check for phrasing that reads as machine-written.",
  },
  {
    title: "SEO Basics on Every Post",
    body: "Slug, meta title, meta description and target keywords are written with the post.",
  },
  {
    title: "Search Console and Analytics",
    body: "Connect Google Search Console and Analytics to see which searches bring people to your posts. Read-only access.",
  },
  {
    title: "One-Click Publishing",
    body: `${ONE_CLICK_AND}. ${SHOPIFY_TODAY}`,
  },
];

const CREDIT_COSTS = [
  { action: "Blog post", credits: "150 on Claude Sonnet 5.5, the default (50 on budget models such as GPT 6 Luna and Claude Haiku 5.5, 250 on premium models such as Claude Opus 5.5 and GPT 5.5)" },
  { action: "Thumbnail image", credits: "55 (free with your first post)" },
  { action: "Image inside a post (Solopreneur and up)", credits: "53" },
  { action: "Outline", credits: "15 (free on paid plans)" },
  { action: "Topic refresh", credits: "10 (free on paid plans)" },
  { action: "Rewrite (paid plans)", credits: "30 (50 on premium models)" },
];

const [SOLO, GROWTH, AUTOPILOT] = [planByTier("solopreneur"), planByTier("growth"), planByTier("autopilot")];

// Team questions, built from lib/pricing.ts so seat counts and prices match the plan cards.
const FAQS: Faq[] = [
  {
    q: "Which plan fits a team of 3?",
    a: `${GROWTH.name}. It's $${GROWTH.price} a month for up to ${GROWTH.seats} team members and includes ${GROWTH.credits}, enough for about ${GROWTH.posts.replace(/^About /, "").replace(/ a month$/, "")}. ${SOLO.name} covers ${SOLO.seats} people, and ${AUTOPILOT.name} ($${AUTOPILOT.price}) has no limit on team members.`,
  },
  {
    q: "Can my team share one account?",
    a: `Yes. That's how teams work in Draftly. Everyone you add signs in to the same account, writes for the same brand voice and spends the same pool of credits. Free has 1 seat, ${SOLO.name} ${SOLO.seats}, ${GROWTH.name} ${GROWTH.seats} and ${AUTOPILOT.name} unlimited.`,
  },
  {
    q: "Do team members cost extra?",
    a: "No. There's no per-seat charge. Each plan includes a set number of team members, you included. If your team outgrows the plan, move up a plan.",
  },
  {
    q: "Can one account run blogs for several websites?",
    a: `Yes, on ${SOLO.name}, ${GROWTH.name} or ${AUTOPILOT.name}. Each extra website costs $${SITE_ADDON.price} a month and comes with its own ${SITE_ADDON.credits} credits a month, so one client's posts never use another's credits. Free accounts and the WordPress plugin plans cover one website.`,
  },
];

export default async function PricingPage() {
  const { marketingSettings: s } = await getHomepageData();
  const registerUrl = `${s.appName}/register`;

  return (
    <>
      <Header />
      <TrackView event="pricing_viewed" />
      <main className="pt-28 pb-24 px-4" style={{ background: "var(--color-bg-primary)" }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(softwareApplicationJsonLd, faqJsonLd(FAQS)) }} />
        <section className="container-draftly max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h1 className="page-heading mb-6" style={{ fontSize: "clamp(2.25rem, 5.5vw, 64px)" }}>
              Better AI Blogs
              <br />
              <AccentText squiggle="basic" color="var(--color-accent)" squiggleColor="#ffce59">
                Starting at ${Math.min(...PAID_PLANS.map((p) => p.price))}/mo
              </AccentText>
            </h1>
            <p className="text-lg" style={{ color: "var(--color-text-secondary)" }}>
              Every plan writes in your brand&apos;s voice and publishes straight to your CMS. Paid plans add volume,
              your choice of AI model, AI images inside your posts and, on the {AUTOPILOT.name} plan, posting schedules you turn on.
            </p>
          </div>

          <PricingPlans registerUrl={registerUrl} freeCtaText={s.heroCtaText} cardHeading="h2" />

          <PlanCompare />

          <ul className="mt-8 max-w-2xl mx-auto space-y-1.5 text-sm" style={{ color: "var(--color-text-muted)" }}>
            <li>
              {AUTOPILOT_CREDITS_NOTE} Post counts assume the default model, Claude Sonnet 5.5. Premium models such as
              Claude Opus 5.5 use about 1.7x the credits per post. {READER_QUALITY_EVIDENCE}
            </li>
            <li>{AUTOPILOT_RULES}</li>
            <li>
              The free post is your only free generation. Rewrites, outlines and AI edits need a paid plan. Free credits
              cover checks, topic ideas and thumbnails.
            </li>
            <li>
              Every post is checked against{" "}
              <a href="/seo-copywriting" style={{ color: "var(--color-accent)" }}>our writing rules</a>.
            </li>
            <li>Need more SEO data? Data packs add 100 calls for $10.</li>
            <li>{TEAM_NOTE}</li>
            <li>
              {CANCEL_NOTE} Your plan runs to the end of the period you paid for (
              <a href={BILLING_TERMS_HREF} style={{ color: "var(--color-accent)" }}>billing terms</a>).
            </li>
            <li>Available to businesses in the United States only.</li>
          </ul>
        </section>

        <section className="container-draftly max-w-5xl mt-24">
          <h2 className="text-3xl font-medium text-center mb-10" style={{ letterSpacing: "-0.03em" }}>
            Included on{" "}
            <AccentText squiggle="basic" color="var(--color-accent)" squiggleColor="#ffce59">
              Every Plan
            </AccentText>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EVERY_PLAN.map((item) => (
              <div key={item.title} className="p-6 card-depth" style={{ background: "var(--color-bg-surface)" }}>
                <h3 className="font-semibold mb-2">{item.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          className="container-draftly max-w-5xl mt-24 rounded-2xl p-8 sm:p-12 grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-8 items-center"
          style={{ background: "#111", color: "var(--color-text-inverted)" }}
        >
          <div className="min-w-0">
          <h2 className="text-3xl font-medium mb-4" style={{ letterSpacing: "-0.03em" }}>
            Draftly Inside{" "}
            <AccentText squiggle="squiggle" color="var(--color-accent)" squiggleColor="#2f8ccc">
              Claude, ChatGPT and Cursor
            </AccentText>
          </h2>
          <div className="max-w-2xl space-y-4 text-base leading-relaxed" style={{ color: "#bbb" }}>
            <p>
              Connect Draftly to Claude, ChatGPT, Cursor or Claude Code with one URL. Your assistant reads your brand
              voice, your posts and your topic ideas, and pulls live SEO data while it plans and writes with you.{" "}
              {PUBLISH_LINE}
            </p>
            <p>
              Every paid plan includes keyword data. {GROWTH.name} adds the live top 10 and domain data, and {AUTOPILOT.name} opens
              every dataset, including keyword gaps and backlinks. Data packs add more lookups any time.
            </p>
            <p className="font-semibold text-white">
              Free accounts can connect too. {FREE_POST_LINE}{" "}
              <a href="/mcp" className="underline" style={{ color: "#ffce59" }}>
                Read the setup guide
              </a>
            </p>
          </div>
          </div>
          <ConnectorDiagram tone="dark" className="w-full" />
        </section>

        <section className="container-draftly max-w-5xl mt-24 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-2xl font-medium mb-3" style={{ letterSpacing: "-0.03em" }}>
              How Credits Work
            </h2>
            <p className="text-sm leading-relaxed mb-5" style={{ color: "var(--color-text-secondary)" }}>
              Each plan comes with a monthly credit balance. Actions spend credits at these rates.
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--color-border-strong)" }}>
                  <th className="text-left py-2 font-semibold">Action</th>
                  <th className="text-right py-2 font-semibold">Credits</th>
                </tr>
              </thead>
              <tbody>
                {CREDIT_COSTS.map((row) => (
                  <tr key={row.action} style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <td className="py-2" style={{ color: "var(--color-text-secondary)" }}>
                      {row.action}
                    </td>
                    <td className="py-2 text-right" style={{ color: "var(--color-text-secondary)" }}>
                      {row.credits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h2 className="text-2xl font-medium mb-3" style={{ letterSpacing: "-0.03em" }}>
              The Models You Can Pick
            </h2>
            <p className="text-sm leading-relaxed mb-5" style={{ color: "var(--color-text-secondary)" }}>
              Free accounts write with Claude Haiku 5.5. Paid plans choose per post from all {APP_MODEL_COUNT}. Credits are per blog post.
            </p>
            <ul className="space-y-2 text-sm">
              {APP_MODELS.map((m) => (
                <li key={m.name} className="flex items-center gap-2.5" style={{ color: "var(--color-text-secondary)" }}>
                  <ProviderLogo model={m.name} size={18} className="text-[color:var(--color-text-primary)]" />
                  <span>
                    {m.name}
                    {m.note && ` (${m.note})`}
                  </span>
                  <span className="ml-auto tabular-nums">{m.credits}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="container-draftly max-w-5xl">
          <FaqList faqs={FAQS} />
        </div>

        <section className="container-draftly max-w-2xl mt-24 text-center">
          <h2 className="text-3xl font-medium mb-4" style={{ letterSpacing: "-0.03em" }}>
            Start With One Free Post
          </h2>
          <p className="mb-8" style={{ color: "var(--color-text-secondary)" }}>
            Paste your URL and Draftly writes your first post. No credit card required.
          </p>
          <SiteUrlForm label={s.heroCtaText || "Generate Free Post"} className="flex justify-center" />
        </section>
      </main>
      <Footer />
    </>
  );
}
