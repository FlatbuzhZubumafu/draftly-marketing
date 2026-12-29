import { Check } from "lucide-react";
import { CANCEL_NOTE, FIRST_MONTH_OFFER, PLANS } from "@/lib/pricing";
import { planSignupUrl } from "@/lib/plan-signup";

/**
 * The four plan cards. Shared by /pricing and the homepage so the two can never
 * disagree. `cardHeading` keeps the heading outline valid on each page.
 */
export function PricingPlans({
  registerUrl,
  freeCtaText,
  cardHeading = "h3",
}: {
  registerUrl: string;
  freeCtaText: string;
  cardHeading?: "h2" | "h3";
}) {
  const CardHeading = cardHeading;
  return (
    <>
      <p className="mb-8 text-center text-sm" style={{ color: "var(--color-text-secondary)" }}>
        <span
          className="block w-fit mx-auto mb-2 sm:inline-block sm:mr-2 sm:mb-0 px-3 py-1 rounded-full font-semibold"
          style={{ background: "#ffce59", color: "var(--color-text-primary)" }}
        >
          {FIRST_MONTH_OFFER.badge}
        </span>
        {FIRST_MONTH_OFFER.note}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className="relative flex flex-col p-6 rounded-xl card-depth"
            style={{
              background: plan.highlight ? "var(--color-bg-primary)" : "var(--color-bg-surface)",
              border: plan.highlight ? "2px solid var(--color-accent)" : "1px solid var(--color-border)",
            }}
          >
            {plan.highlight && (
              <span
                className="absolute -top-3 left-6 px-3 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: "var(--color-accent)", color: "var(--color-text-inverted)" }}
              >
                {plan.highlight}
              </span>
            )}
            <CardHeading className="text-xl font-semibold">{plan.name}</CardHeading>
            <p className="mt-3 flex items-baseline gap-1">
              <span className="text-4xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                ${plan.price}
              </span>
              <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                /month
              </span>
            </p>
            <p className="mt-1 text-sm font-semibold" style={{ color: "var(--color-accent)" }}>
              {plan.posts}
            </p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
              {plan.credits.replace(" a month", "")} · {plan.seats === null ? "Unlimited team members" : `${plan.seats} team ${plan.seats === 1 ? "member" : "members"}`}
            </p>
            <p className="mt-4 text-sm font-medium leading-snug" style={{ color: "var(--color-text-primary)" }}>
              {plan.pitch}
            </p>

            <ul className="mt-4 space-y-2 text-sm leading-snug flex-1">
              {plan.includesFrom && (
                <li className="font-semibold" style={{ color: "var(--color-text-primary)" }}>
                  Everything in {plan.includesFrom}, plus:
                </li>
              )}
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2" style={{ color: "var(--color-text-secondary)" }}>
                  <Check className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "var(--color-accent)" }} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            {/* Paid cards carry ?plan= with the card's tier, so the app goes on to checkout for that plan after signup. */}
            <a
              href={planSignupUrl(registerUrl, plan.tier)}
              className={`btn mt-6 justify-center text-sm ${plan.highlight ? "btn-primary" : ""}`}
              style={
                plan.highlight
                  ? undefined
                  : { border: "1px solid var(--color-border-strong)", color: "var(--color-text-primary)" }
              }
            >
              {plan.price === 0 ? freeCtaText : `Start on ${plan.name}`}
            </a>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-xs" style={{ color: "var(--color-text-muted)" }}>
        {CANCEL_NOTE}
      </p>
    </>
  );
}
