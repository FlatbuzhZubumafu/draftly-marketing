import { getHomepageData } from "@/lib/graphql";
import { LOGO_SRC } from "@/lib/site";
import { HeaderInteractions } from "./HeaderInteractions";
import { Menu } from "lucide-react";

export async function Header() {
  const { marketingSettings: s } = await getHomepageData();
  const registerUrl = `${s.appName}/register`;
  // The app shows signup on every logged-out path except /login.
  const loginUrl = `${s.appName}/login`;

  return (
    <>
      <HeaderInteractions />
      <header
        id="site-header"
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: "transparent",
          borderBottom: "1px solid transparent",
        }}
      >
        <div className="container-draftly flex items-center justify-between py-4">
          <a href="/" className="flex items-center gap-2.5">
            <img src={LOGO_SRC} alt={s.companyName} width={64} height={64} className="h-8 w-auto" />
            <span
              className="text-[26px] font-bold lowercase"
              style={{ letterSpacing: "var(--tracking-logo)", color: "var(--color-text-primary)" }}
            >
              {s.companyName.toLowerCase()}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            <a href="/#how-it-works" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">How it works</a>
            <a href="/features" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">Features</a>
            <a href="/#testimonials" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">Reviews</a>
            <a href="/pricing" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">Pricing</a>
            {/* lg and up only: at md widths the header has no room for a seventh link (it's in the footer). */}
            <a href="/for-teams" className="hidden lg:inline text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">Teams</a>
            <a href="/blog" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">Blog</a>
            <a href="/#faq" className="text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-4">
            <a href={loginUrl} className="hidden sm:inline text-[15px] font-medium text-text-secondary hover:text-text-primary transition-colors">
              Log in
            </a>
            {/* Below md the CTA lives in the mobile menu and the sticky bottom bar */}
            <div className="hidden md:block">
              <a href={registerUrl} className="btn btn-primary text-sm">
                {s.heroCtaText}
              </a>
            </div>
            <button
              id="mobile-toggle"
              className="md:hidden p-2"
              aria-label="Menu"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        <nav
          id="mobile-menu"
          className="md:hidden px-6 py-4 space-y-3"
          style={{ display: "none", background: "var(--color-bg-primary)", borderBottom: "1px solid var(--color-border)" }}
        >
          <a href="/#how-it-works" className="block text-[15px] font-medium text-text-secondary">How it works</a>
          <a href="/features" className="block text-[15px] font-medium text-text-secondary">Features</a>
          <a href="/#testimonials" className="block text-[15px] font-medium text-text-secondary">Reviews</a>
          <a href="/pricing" className="block text-[15px] font-medium text-text-secondary">Pricing</a>
          <a href="/for-teams" className="block text-[15px] font-medium text-text-secondary">Teams</a>
          <a href="/blog" className="block text-[15px] font-medium text-text-secondary">Blog</a>
          <a href="/#faq" className="block text-[15px] font-medium text-text-secondary">FAQ</a>
          <a href={loginUrl} className="block text-[15px] font-medium text-text-secondary">Log in</a>
          <div className="flex pt-2">
            <a href={registerUrl} className="btn btn-primary w-full justify-center">
              {s.heroCtaText}
            </a>
          </div>
        </nav>
      </header>

      {/* Sticky mobile CTA — revealed by HeaderInteractions once the hero scrolls out of view */}
      <div
        id="mobile-cta-bar"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex px-4 pt-3"
        style={{
          background: "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderTop: "1px solid var(--color-border)",
          paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))",
          transform: "translateY(120%)",
          opacity: 0,
          visibility: "hidden",
          pointerEvents: "none",
          transition: "transform var(--transition-slow), opacity var(--transition-slow), visibility var(--transition-slow)",
        }}
      >
        <a href={registerUrl} className="btn btn-primary w-full justify-center">
          {s.heroCtaText}
        </a>
      </div>
    </>
  );
}
