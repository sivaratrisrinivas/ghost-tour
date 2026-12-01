import type { Severity } from "@/lib/tour/types";

export type CardTone = Severity | "neutral";

/**
 * R13.2: high cards dominate (thick edge, faint tint, deeper shadow); medium and low get a thin edge;
 * neutral cards have no edge. Severity is also always named in text, so colour is never the only cue.
 */
const TONE: Record<CardTone, string> = {
  high: "border-l-[6px] border-l-sev-high bg-sev-high/[0.06] shadow-xl shadow-black/40 ring-1 ring-sev-high/25",
  medium: "border-l-4 border-l-sev-medium/70 bg-slate-900/80 shadow-lg shadow-black/30",
  low: "border-l-4 border-l-sev-low/70 bg-slate-900/80 shadow-lg shadow-black/30",
  neutral: "bg-slate-900/80",
};

type CardProps = { tone?: CardTone; as?: "div" | "li" | "section"; className?: string; children: React.ReactNode } & Omit<
  React.HTMLAttributes<HTMLElement>,
  "className" | "children"
>;

export default function Card({ tone = "neutral", as: Tag = "div", className = "", children, ...rest }: CardProps) {
  return (
    <Tag {...rest} className={`rounded-card border border-slate-700 p-card ${TONE[tone]} ${className}`}>
      {children}
    </Tag>
  );
}
