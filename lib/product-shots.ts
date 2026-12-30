import { FIRST_POST_TIME, SITE_URL } from "@/lib/site";
import { PLANS, joinList } from "@/lib/pricing";

/** Real screenshots of app.draftly.blog (demo account, October 2026) and graphics built from them. */
export interface ProductShot {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

const shot = (file: string, width: number, height: number, alt: string, caption: string): ProductShot => ({
  src: `/images/product/${file}`,
  width,
  height,
  alt,
  caption,
});

export const SHOWCASE_WIDE = shot(
  "showcase-wide.webp", 1600, 574,
  "Draftly's setup screen with harborandpineplumbing.com entered as the website URL, beside an example draft Claude Sonnet 5.5 wrote for Harbor & Pine Plumbing, a made-up plumber: How Often to Flush a Water Heater: A Homeowner's Guide, 1,118 words, an SEO score of 60 out of 100, and the opening section of the article",
  `A website URL in, a 1,118-word draft with an SEO score out, in ${FIRST_POST_TIME}.`,
);
export const SHOWCASE_TALL = shot("showcase-tall.webp", 800, 1125, SHOWCASE_WIDE.alt, SHOWCASE_WIDE.caption);

/** One per How It Works step, in step order. */
export const STEP_SHOTS: ProductShot[] = [
  shot("how-1-url.webp", 900, 574,
    "Draftly's Set Up Your Website screen asking for a website URL, with the steps Reads your site, Finds this week's relevant headlines and Writes your post",
    "Paste your URL. Draftly reads your homepage first."),
  shot("how-2-topics.webp", 900, 588,
    "Draftly's Blog Inspiration panel listing trending industry articles from Search Engine Journal, each with an Add Your Take button",
    "Trending articles from your industry, each one a click away from a post."),
  shot("how-3-post.webp", 900, 614,
    "A Draftly draft titled How Often to Flush a Water Heater: A Homeowner's Guide, opening with question-style subheadings such as How often should you flush your water heater? and Why does a water heater need a flush?",
    "The draft: question-style headings, the answer first and plain sentences."),
];

/** The homepage feature carousel: number, title and description sit above each equal-size (4:3) image. */
export interface FeatureSlide {
  title: string;
  description: string;
  shot: ProductShot;
  /** The slide's /feature page. */
  href: string;
}
export const FEATURE_SLIDES: FeatureSlide[] = [
  {
    title: "Your brand voice, dialed in",
    href: "/feature/brand-voice",
    description: "Draftly sets your tone sliders from your own website. Move any of them and every new post follows.",
    shot: shot("feature-slide-voice.webp", 1600, 1200,
      "Draftly's Voice and Tone sliders: Friendly 75, Authoritative 80, Formal 40, Technical 55 and Empathetic 85",
      "Brand voice sliders, set from your site and adjustable any time."),
  },
  {
    title: "Your topic, your model",
    href: "/feature/ai-models",
    description: "Type any topic and pick the model that writes it. Claude Sonnet 5.5 is the default. Paid plans can pick any other model, including GPT 6 Luna, Gemini and DeepSeek.",
    shot: shot("feature-slide-models.webp", 1600, 1200,
      "Draftly's Write Your Own Topic screen on the Free plan with a topic box and a model picker: Claude Sonnet 5.5 (default, Best quality, 150 credits) selected, GPT 5.4 Mini at 150 credits, and GPT 6 Luna (Budget), Claude Haiku 4.5, Claude Sonnet 4.6, GPT 5.4, Gemini 3 Flash and DeepSeek V3.2 locked",
      "Pick the model per post. Paid plans can use any of them, including GPT 6 Luna, Gemini and DeepSeek."),
  },
  {
    title: "SEO meta, drafted every time",
    href: "/feature/seo-meta",
    description: "Every draft comes with a URL slug, a meta title and a meta description, sized for how they show in Google.",
    shot: shot("feature-slide-meta.webp", 1600, 1200,
      "SEO fields Draftly wrote for an example water heater post (URL slug how-often-to-flush-water-heater, meta title and meta description) and a preview of how that title and description can appear in a Google result for a made-up plumber, Harbor & Pine Plumbing",
      "Slug, meta title and meta description come with every draft."),
  },
];

/** Equal 16:10 card thumbnails (homepage guides, Keep reading, the /blog hub), keyed by destination. */
export const GUIDE_THUMBS: Record<string, ProductShot> = {
  "/ai-copywriter": shot("guide-thumb-ai-copywriter.webp", 1280, 800,
    "Preview of the AI copywriter page: a website URL going into Draftly and a finished 1,118-word draft about flushing a water heater coming out", ""),
  "/seo-copywriting": shot("guide-thumb-seo-copywriting.webp", 1280, 800,
    "Preview of the SEO copywriting rules page: a generic AI opening for a water heater post with four flagged rules beside Draftly's opening for the same post with none", ""),
  "/best-ai-for-writing": shot("guide-thumb-best-ai.webp", 1280, 800,
    "Preview of the Best AI for writing page: the leaderboard of 14 models scored on formatting, voice and cost", ""),
  // "/mcp" has no screenshot: its card draws components/ConnectorDiagram (ThumbCard THUMB_ART).
  "/ai-seo-agency-vs-tool": shot("guide-thumb-agency-vs-tool.webp", 1280, 800,
    "Preview of the AI SEO agency vs tool page: a table matching business situations to an agency, a tool or both", ""),
  "/jasper-vs-draftly": shot("guide-thumb-jasper-vs-draftly.webp", 1280, 800,
    "Preview of the Jasper vs Draftly page: bake-off scorecard across four real businesses, average Human voice 80 for Jasper and 99 for Draftly, Reads as AI 30 and 22, own-site links 0 and 10", ""),
  // Plan names and prices from lib/pricing.ts PLANS. The picture crops the $100 card after "Au",
  // so it fits the Auto-AI name as well as the old Autopilot one.
  "/pricing": shot("guide-thumb-pricing.webp", 1280, 800,
    `Preview of the pricing page: ${joinList(PLANS.map((p) => (p.price === 0 ? p.name : `${p.name} at $${p.price}`)))} a month`, ""),
  "/wordpress-ai-plugin": shot("guide-thumb-wordpress-plugin.webp", 1280, 800,
    "Preview of the WordPress AI plugin page: the Draftly plugin inside WordPress suggesting edits to a post, each with Approve and Skip buttons", ""),
  "/blog-writing-service": shot("guide-url-to-post.webp", 1600, 900,
    "Preview of the blog writing service page: Draftly's setup screen with a website URL beside a finished 1,118-word example draft for a made-up plumber", ""),
  "/for-teams": shot("guide-brand-voice-sliders.webp", 1600, 900,
    "Preview of the Draftly for teams page: the Voice and Tone sliders every writer on a team shares, Friendly 75, Authoritative 80, Formal 40, Technical 55 and Empathetic 85", ""),
  "/blog": shot("guide-thumb-blog.webp", 1280, 800,
    "Preview of the Draftly blog: guide cards for the AI copywriter, SEO copywriting rules and the best AI for writing", ""),
};

// The image still draws Shopify among the platforms. The alt text describes the picture, and the
// caption says Shopify is copy and paste until the Shopify app is live (lib/publishing.ts).
export const INTEGRATIONS_SHOT = shot(
  "integrations.webp", 1400, 616,
  "The Draftly logo linked to the logos of WordPress, Shopify, Webflow, Ghost, Squarespace and HubSpot",
  "One draft, six places it can go. Shopify is copy and paste for now.",
);

/** 16:9 graphics for the long-form guide pages (/ai-copywriter, /seo-copywriting, /ai-seo-agency-vs-tool). */
export const GUIDE_SHOTS = {
  urlToPost: shot("guide-url-to-post.webp", 1600, 900,
    "Draftly's setup screen with harborandpineplumbing.com entered, beside an example draft Claude Sonnet 5.5 wrote for that made-up plumber: How Often to Flush a Water Heater: A Homeowner's Guide, 1,118 words, SEO score 60/100, Draft status and the opening of the article",
    "A URL in, a 1,118-word draft with SEO meta out. The example plumber is made up."),
  genericVsDraftly: shot("guide-generic-vs-draftly-copy.webp", 1600, 900,
    "A generic AI opening for a post about flushing a water heater, with flagged phrases highlighted (banned_vocabulary, contrast_phrasing, hedging, mechanical_openers), beside the opening of the same post as Draftly wrote it with Claude Sonnet 5.5 for a made-up plumber, which triggers none of them",
    "Draftly's checker flags four rules in the generic paragraph and none in the example Draftly draft."),
  brandVoice: shot("guide-brand-voice-sliders.webp", 1600, 900,
    "Draftly's Voice and Tone sliders: Friendly 75, Authoritative 80, Formal 40, Technical 55 and Empathetic 85",
    "Brand voice sliders, set from your site and adjustable any time."),
  seoMeta: shot("guide-seo-meta-fields.webp", 1600, 900,
    "SEO fields Draftly wrote for an example water heater post: URL slug how-often-to-flush-water-heater, meta title How Often to Flush a Water Heater: A Homeowner's Guide, and meta description",
    "Slug, meta title and meta description come with every draft."),
  modelPicker: shot("guide-model-picker.webp", 1600, 900,
    "Draftly's Write Your Own Topic screen with a model picker: Claude Sonnet 5.5 selected as the default (Best quality, 150 credits), GPT 5.4 Mini at 150 credits, and GPT 6 Luna (Budget), Claude, GPT, Gemini and DeepSeek models locked on the Free plan",
    "Pick the model per post. Paid plans can use any of them, including GPT 6 Luna, Gemini and DeepSeek."),
} satisfies Record<string, ProductShot>;

export const ALL_PRODUCT_SHOTS = [SHOWCASE_WIDE, ...STEP_SHOTS, ...FEATURE_SLIDES.map((f) => f.shot), INTEGRATIONS_SHOT];

export function imageObjectJsonLd(s: ProductShot) {
  return {
    "@type": "ImageObject",
    contentUrl: `${SITE_URL}${s.src}`,
    width: s.width,
    height: s.height,
    ...(s.caption ? { caption: s.caption } : {}),
    description: s.alt,
  };
}
