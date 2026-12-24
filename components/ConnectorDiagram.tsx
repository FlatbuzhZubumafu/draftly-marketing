import Image from "next/image";
import type { ReactNode } from "react";
import { SquareTerminal } from "lucide-react";
import { SiClaude, SiGhost, SiHubspot, SiOpenai, SiSquarespace, SiWebflow, SiWordpress } from "react-icons/si";
import { ProviderLogo } from "@/components/ProviderLogo";
import { LOGO_SRC } from "@/lib/site";
import { MCP_CLIENTS } from "@/lib/mcp";

// How the connector really works, drawn in code so every word stays editable and
// true: your AI drafts through Draftly, and a person reviews and publishes in
// Draftly. It replaces three raster images that showed agents publishing through
// Draftly and listed apps with no setup docs (Grok, OpenClaw, Hermes Agent).
// Only the apps in MCP_CLIENTS (the ones /mcp has setup steps for) appear here.

const AI_ICONS: Record<(typeof MCP_CLIENTS)[number], ReactNode> = {
  Claude: <SiClaude color="#D97757" />,
  ChatGPT: <SiOpenai color="#111" />,
  Cursor: <ProviderLogo provider="Cursor" size={22} className="text-[#111]" />,
  "Claude Code": <SquareTerminal color="#D97757" strokeWidth={2.2} />,
};

// Where a person publishes from Draftly. Shopify comes back when the Shopify app is live: today
// it is copy and paste, not publishing from Draftly (lib/publishing.ts).
const CMS: { name: string; icon: ReactNode }[] = [
  { name: "WordPress", icon: <SiWordpress color="#21759B" /> },
  { name: "Webflow", icon: <SiWebflow color="#146EF5" /> },
  { name: "Ghost", icon: <SiGhost color="#15171A" /> },
  { name: "Squarespace", icon: <SiSquarespace color="#111" /> },
  { name: "HubSpot", icon: <SiHubspot color="#FF7A59" /> },
];

type Tone = "dark" | "light";

function Tile({ icon, label, compact, tone }: { icon: ReactNode; label: string; compact: boolean; tone: Tone }) {
  const box = compact ? "w-8 h-8 text-[18px] rounded-lg" : "w-12 h-12 text-[24px] rounded-xl";
  return (
    <li className="flex flex-col items-center gap-1.5 min-w-0">
      <span
        aria-hidden="true"
        className={`${box} flex items-center justify-center flex-none`}
        style={{ background: "#f5f3ef", boxShadow: "0 2px 0 rgba(0,0,0,0.12)" }}
      >
        {icon}
      </span>
      {/* Compact draws icons only. The label isn't rendered at all, so it doesn't end up as hidden link text in a card. */}
      {!compact && (
        <span className="text-xs font-medium text-center leading-tight" style={{ color: tone === "dark" ? "#ddd" : "var(--color-text-secondary)" }}>
          {label}
        </span>
      )}
    </li>
  );
}

function Step({ children, compact, tone }: { children: ReactNode; compact: boolean; tone: Tone }) {
  const line = tone === "dark" ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)";
  return (
    <div className="flex flex-col items-center">
      <span className={compact ? "h-2" : "h-4"} style={{ borderLeft: `2px dashed ${line}` }} />
      <span
        className={`${compact ? "text-[10px] px-2 py-0.5" : "text-xs sm:text-sm px-3 py-1"} rounded-full font-semibold text-center`}
        style={{ background: tone === "dark" ? "rgba(255,255,255,0.1)" : "#fff", color: tone === "dark" ? "#fff" : "var(--color-text-primary)", border: `1px solid ${line}` }}
      >
        {children}
      </span>
      <span className={compact ? "h-2" : "h-4"} style={{ borderLeft: `2px dashed ${line}` }} />
    </div>
  );
}

/**
 * Your AI apps on top, Draftly in the middle, your CMS below, with the person's
 * publish step in between. `compact` fits a 16:10 card thumbnail (icons only).
 */
export function ConnectorDiagram({ tone = "light", compact = false, className = "" }: { tone?: Tone; compact?: boolean; className?: string }) {
  const muted = tone === "dark" ? "#bbb" : "var(--color-text-muted)";
  return (
    // Compact is decoration inside a link card that carries its own title, so it is hidden from screen readers.
    <figure className={`flex flex-col items-center text-center ${className}`} aria-hidden={compact ? true : undefined}>
      {!compact && (
        <p className="eyebrow mb-3" style={{ color: muted }}>
          Your AI
        </p>
      )}
      <ul className={`flex justify-center ${compact ? "gap-2" : "gap-3 sm:gap-5"}`} aria-label={compact ? undefined : "AI apps Draftly has setup steps for"}>
        {MCP_CLIENTS.map((name) => (
          <Tile key={name} icon={AI_ICONS[name]} label={name} compact={compact} tone={tone} />
        ))}
      </ul>
      <Step compact={compact} tone={tone}>
        {compact ? "Drafts" : "Writes drafts with your brand voice"}
      </Step>
      <div
        className={`flex items-center ${compact ? "gap-1.5 px-3 py-1.5 rounded-lg" : "gap-3 px-5 py-3 rounded-2xl"}`}
        style={{ background: "#ff6b3d", color: "#fff", boxShadow: "0 3px 0 #c4441b" }}
      >
        <Image src={LOGO_SRC} alt="" width={64} height={64} className={compact ? "h-5 w-auto" : "h-8 w-auto"} />
        <span className="text-left">
          <span className={`block font-bold ${compact ? "text-xs" : "text-lg"}`}>Draftly</span>
          {!compact && <span className="block text-xs font-medium opacity-90">Checks each draft and saves it</span>}
        </span>
      </div>
      <Step compact={compact} tone={tone}>
        {compact ? "You publish" : "You review and publish in Draftly"}
      </Step>
      <ul className={`flex flex-wrap justify-center ${compact ? "gap-1.5" : "gap-3 sm:gap-4"}`} aria-label={compact ? undefined : "Where you publish from Draftly"}>
        {CMS.map((c) => (
          <Tile key={c.name} icon={c.icon} label={c.name} compact={compact} tone={tone} />
        ))}
      </ul>
    </figure>
  );
}
